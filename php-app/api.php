<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

startAppSession();

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate');

function sendCompressedJsonBody(int $statusCode, string $json, ?string $preGzipped = null): void
{
    http_response_code($statusCode);
    $acceptEnc = (string)($_SERVER['HTTP_ACCEPT_ENCODING'] ?? '');
    $zlibAlreadyOn = (bool)filter_var((string)ini_get('zlib.output_compression'), FILTER_VALIDATE_BOOLEAN);
    $canGzip = !$zlibAlreadyOn
        && function_exists('gzencode')
        && stripos($acceptEnc, 'gzip') !== false
        && strlen($json) >= 1024;
    if ($canGzip) {
        $gz = ($preGzipped !== null && $preGzipped !== '') ? $preGzipped : gzencode($json, 1);
        if (is_string($gz) && $gz !== '') {
            header('Vary: Accept-Encoding');
            header('Content-Encoding: gzip');
            header('Content-Length: ' . (string)strlen($gz));
            echo $gz;
            exit;
        }
    }
    header('Content-Length: ' . (string)strlen($json));
    echo $json;
    exit;
}

function jsonResponse(int $statusCode, array $data): void
{
    $json = (string)json_encode($data, JSON_UNESCAPED_UNICODE);
    sendCompressedJsonBody($statusCode, $json);
}

function getPhpPublicBootstrapCachePaths(): array
{
    return [
        'json' => DATA_DIR . DIRECTORY_SEPARATOR . 'cache_public_bootstrap.json',
        'gz' => DATA_DIR . DIRECTORY_SEPARATOR . 'cache_public_bootstrap.json.gz',
    ];
}

function invalidatePhpPublicBootstrapCache(): void
{
    $paths = getPhpPublicBootstrapCachePaths();
    if (is_file($paths['json'])) {
        @unlink($paths['json']);
    }
    if (is_file($paths['gz'])) {
        @unlink($paths['gz']);
    }
}

function getJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function verifyCsrf(): void
{
    $headerToken = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    $sessionToken = (string)($_SESSION['csrf_token'] ?? '');
    if ($headerToken === '' || $sessionToken === '' || !hash_equals($sessionToken, $headerToken)) {
        jsonResponse(403, ['ok' => false, 'error' => 'Session หมดอายุหรือไม่ถูกต้อง กรุณารีเฟรชหน้าเว็บแล้วลองใหม่อีกครั้ง']);
    }
}

function currentRole(): string
{
    return (string)($_SESSION['auth']['role'] ?? 'guest');
}

function requireRoles(array $allowedRoles): void
{
    if (!in_array(currentRole(), $allowedRoles, true)) {
        jsonResponse(403, ['ok' => false, 'error' => 'ท่านไม่มีสิทธิ์ดำเนินการในส่วนนี้ กรุณาเข้าสู่ระบบด้วยสิทธิ์ที่เหมาะสม']);
    }
}

function findCompetition(string $compId): ?array
{
    foreach (getCompetitions() as $comp) {
        if ($comp['id'] === $compId) {
            return $comp;
        }
    }
    return null;
}

function isChairmanJudgePosition(string $position): bool
{
    return strpos($position, 'ประธาน') !== false && strpos($position, 'รองประธาน') === false;
}

function normalizePhpPinDigits($raw): string
{
    $str = trim((string)$raw);
    if ($str === '') {
        return '';
    }
    return str_replace(
        ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'],
        ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
        $str
    );
}

function derivePhpPinFromPhoneLast6($rawPhone): string
{
    $digits = preg_replace('/\D/', '', normalizePhpPinDigits($rawPhone));
    if (!is_string($digits) || strlen($digits) < 6) {
        return '';
    }
    return substr($digits, -6);
}

function extractPhpJudgeQrTokenInput($raw): ?string
{
    $trimmed = trim((string)$raw);
    if ($trimmed === '') {
        return null;
    }
    $candidate = '';
    if (stripos($trimmed, 'MAKHA70:JDG:') === 0) {
        $candidate = trim(substr($trimmed, strlen('MAKHA70:JDG:')));
    } elseif (preg_match('/^https?:\/\//i', $trimmed)) {
        $parts = @parse_url($trimmed);
        if (!is_array($parts)) {
            return null;
        }
        $query = [];
        if (!empty($parts['query'])) {
            parse_str((string)$parts['query'], $query);
        }
        $candidate = trim((string)($query['judgeQr'] ?? ($query['jqr'] ?? '')));
        if ($candidate === '' && !empty($parts['fragment'])) {
            if (preg_match('/(?:judgeQr|jqr)=([^&]+)/i', (string)$parts['fragment'], $hm)) {
                $candidate = trim(rawurldecode($hm[1]));
            }
        }
    } else {
        $candidate = $trimmed;
    }
    if (!preg_match('/^[A-Za-z0-9_-]{12,128}$/', $candidate)) {
        return null;
    }
    return $candidate;
}

function findPhpJudgeByQrToken(array $db, string $token): ?array
{
    $matched = null;
    foreach (($db['judges'] ?? []) as $jdg) {
        if (!is_array($jdg)) {
            continue;
        }
        $jt = (string)($jdg['qrToken'] ?? '');
        if ($jt !== '' && hash_equals($jt, $token)) {
            $matched = $jdg;
        }
    }
    return $matched;
}

function getPhpPinThrottlePath(): string
{
    ensureStorageDirs();
    return DATA_DIR . DIRECTORY_SEPARATOR . 'qr_pin_throttle.json';
}

function checkPhpJudgePinLockRemainingSec(string $judgeId): int
{
    $path = getPhpPinThrottlePath();
    $data = readJsonFileLocked($path);
    if (!is_array($data)) {
        return 0;
    }
    $rec = $data[$judgeId] ?? null;
    if (!is_array($rec)) {
        return 0;
    }
    $lockedUntil = (int)($rec['lockedUntil'] ?? 0);
    $now = time();
    if ($lockedUntil <= $now) {
        return 0;
    }
    return $lockedUntil - $now;
}

function recordPhpJudgePinFailure(string $judgeId): array
{
    $path = getPhpPinThrottlePath();
    $fp = @fopen($path, 'c+');
    $now = time();
    $nextCount = 1;
    $lockedUntil = 0;
    if ($fp) {
        flock($fp, LOCK_EX);
        $raw = stream_get_contents($fp);
        $data = json_decode((string)$raw, true);
        if (!is_array($data)) {
            $data = [];
        }
        $prev = is_array($data[$judgeId] ?? null) ? $data[$judgeId] : null;
        $prevLocked = $prev ? (int)($prev['lockedUntil'] ?? 0) : 0;
        $baseCount = ($prev && ($prevLocked === 0 || $prevLocked > $now)) ? (int)($prev['count'] ?? 0) : 0;
        $nextCount = $baseCount + 1;
        $lockedUntil = $nextCount >= 5 ? ($now + 300) : 0;
        $data[$judgeId] = ['count' => $nextCount, 'lockedUntil' => $lockedUntil];
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($data, JSON_UNESCAPED_UNICODE));
        fflush($fp);
        flock($fp, LOCK_UN);
        fclose($fp);
    }
    return ['count' => $nextCount, 'lockedUntil' => $lockedUntil];
}

function clearPhpJudgePinFailures(string $judgeId): void
{
    $path = getPhpPinThrottlePath();
    if (!file_exists($path)) {
        return;
    }
    $fp = @fopen($path, 'c+');
    if ($fp) {
        flock($fp, LOCK_EX);
        $raw = stream_get_contents($fp);
        $data = json_decode((string)$raw, true);
        if (is_array($data) && isset($data[$judgeId])) {
            unset($data[$judgeId]);
            ftruncate($fp, 0);
            rewind($fp);
            fwrite($fp, json_encode($data, JSON_UNESCAPED_UNICODE));
            fflush($fp);
        }
        flock($fp, LOCK_UN);
        fclose($fp);
    }
}

function isPhpJudgeOwnSchoolRestricted(?array $judge, ?array $reg): bool
{
    if (!$judge || !$reg) {
        return false;
    }
    $jSch = trim((string)($judge['schoolId'] ?? ''));
    $rSch = trim((string)($reg['schoolId'] ?? ''));
    $compId = (string)($reg['competitionId'] ?? '');
    if ($jSch === '' || $rSch === '' || $compId === 'comp-7') {
        return false;
    }
    return $jSch === $rSch;
}

function buildPhpExcludedJudgesForReg(array $db, array $reg): array
{
    $regId = (string)($reg['id'] ?? '');
    $excluded = is_array($db['recusedJudges'][$regId] ?? null) ? $db['recusedJudges'][$regId] : [];
    $rSch = trim((string)($reg['schoolId'] ?? ''));
    $compId = (string)($reg['competitionId'] ?? '');
    if ($rSch !== '' && $compId !== 'comp-7') {
        foreach (($db['judges'] ?? []) as $j) {
            if (isSameJudgePanelCompetition((string)($j['competitionId'] ?? ''), $compId) && trim((string)($j['schoolId'] ?? '')) === $rSch) {
                $excluded[(string)($j['id'] ?? '')] = true;
            }
        }
    }
    return $excluded;
}

function calcPhpNormalizedAvg100($scoresObj, $recusedMap): array
{
    if (!is_array($scoresObj) || count($scoresObj) === 0) {
        return ['average100' => 0.0, 'judgeCount' => 0];
    }
    $vals = [];
    foreach ($scoresObj as $jid => $v) {
        if (!empty($recusedMap[(string)$jid])) {
            continue;
        }
        if (is_numeric($v) && !is_nan((float)$v)) {
            $vals[] = (float)$v;
        }
    }
    if (count($vals) === 0) {
        return ['average100' => 0.0, 'judgeCount' => 0];
    }
    $avg = round(array_sum($vals) / count($vals), 2);
    return ['average100' => $avg, 'judgeCount' => count($vals)];
}

function normalizePhpDharmaChoice($raw): string
{
    $s = trim((string)($raw ?? ''));
    if ($s === '') {
        return '';
    }
    $upper = strtoupper($s);
    if ($upper === 'A' || $s === 'ก' || $s === '1' || $s === '๑') return 'A';
    if ($upper === 'B' || $s === 'ข' || $s === '2' || $s === '๒') return 'B';
    if ($upper === 'C' || $s === 'ค' || $s === '3' || $s === '๓') return 'C';
    if ($upper === 'D' || $s === 'ง' || $s === '4' || $s === '๔') return 'D';
    return '';
}

function normalizePhpDharmaQuizConfig($raw): array
{
    $rawArr = is_array($raw) ? $raw : [];
    $qCountRaw = (int)($rawArr['questionCount'] ?? 50);
    $questionCount = max(1, min(100, $qCountRaw > 0 ? $qCountRaw : 50));
    $defaultPoints = round(100.0 / $questionCount, 2);
    $ptsRaw = isset($rawArr['pointsPerQuestion']) && is_numeric($rawArr['pointsPerQuestion'])
        ? (float)$rawArr['pointsPerQuestion']
        : $defaultPoints;
    $pointsPerQuestion = ($ptsRaw > 0 && !is_nan($ptsRaw)) ? round(min(100.0, max(0.01, $ptsRaw)), 2) : $defaultPoints;
    $choiceStyle = (($rawArr['choiceStyle'] ?? 'thai') === 'num') ? 'num' : 'thai';
    $rawKey = is_array($rawArr['answerKey'] ?? null) ? $rawArr['answerKey'] : [];
    $answerKey = [];
    for ($i = 0; $i < $questionCount; $i++) {
        $answerKey[] = normalizePhpDharmaChoice($rawKey[$i] ?? '');
    }
    return [
        'questionCount' => $questionCount,
        'pointsPerQuestion' => $pointsPerQuestion,
        'choiceStyle' => $choiceStyle,
        'answerKey' => $answerKey,
        'updatedAt' => (is_string($rawArr['updatedAt'] ?? null) && trim($rawArr['updatedAt']) !== '') ? $rawArr['updatedAt'] : gmdate('c'),
        'updatedBy' => (is_string($rawArr['updatedBy'] ?? null)) ? trim($rawArr['updatedBy']) : '',
    ];
}

function gradePhpDharmaQuizAnswers(array $cfg, $rawAnswers): array
{
    $answersInput = is_array($rawAnswers) ? $rawAnswers : [];
    $qCount = (int)($cfg['questionCount'] ?? 50);
    $pts = (float)($cfg['pointsPerQuestion'] ?? 2.0);
    $keyArr = is_array($cfg['answerKey'] ?? null) ? $cfg['answerKey'] : [];
    $answers = [];
    $correctCount = 0;
    $answeredCount = 0;
    for ($i = 0; $i < $qCount; $i++) {
        $ans = normalizePhpDharmaChoice($answersInput[$i] ?? '');
        $answers[] = $ans;
        if ($ans !== '') {
            $answeredCount++;
        }
        $keyChoice = normalizePhpDharmaChoice($keyArr[$i] ?? '');
        if ($keyChoice !== '' && $ans === $keyChoice) {
            $correctCount++;
        }
    }
    $score = round(min(100.0, $correctCount * $pts), 2);
    return [
        'answers' => $answers,
        'correctCount' => $correctCount,
        'answeredCount' => $answeredCount,
        'score' => $score,
    ];
}

function removeRegFromPhpCompetitionOrders(array &$db, string $regId): void
{
    if ($regId === '' || !isset($db['competitionOrders']) || !is_array($db['competitionOrders'])) {
        return;
    }
    foreach ($db['competitionOrders'] as $orderKey => $rec) {
        if (!is_array($rec) || !is_array($rec['order'] ?? null)) {
            continue;
        }
        if (!in_array($regId, $rec['order'], true)) {
            continue;
        }
        $filtered = array_values(array_filter($rec['order'], static function ($id) use ($regId) {
            return (string)$id !== $regId;
        }));
        if (count($filtered) === 0) {
            unset($db['competitionOrders'][$orderKey]);
        } else {
            $rec['order'] = $filtered;
            $db['competitionOrders'][$orderKey] = $rec;
        }
    }
}

function computePhpQualifyingRankLookup(array $db, string $compId, string $level): array
{
    $normLevel = trim($level);
    $levelRegs = [];
    foreach (($db['registrations'] ?? []) as $r) {
        if (($r['competitionId'] ?? '') === $compId && trim((string)($r['level'] ?? '')) === $normLevel) {
            $levelRegs[] = $r;
        }
    }
    $baseItems = [];
    foreach ($levelRegs as $idx => $reg) {
        $regId = (string)($reg['id'] ?? '');
        $isAbsent = !empty($db['absentRegs'][$regId]);
        $excludedForReg = buildPhpExcludedJudgesForReg($db, $reg);
        $rs = is_array($db['roundScores'][$regId] ?? null) ? $db['roundScores'][$regId] : [];
        $finalScores = $isAbsent ? [] : (is_array($rs['final'] ?? null) ? $rs['final'] : []);
        $hasRoundStore = isset($db['roundScores'][$regId]) && is_array($db['roundScores'][$regId]);
        if ($isAbsent) {
            $qualScores = [];
        } elseif (isset($rs['qualifying']) && is_array($rs['qualifying'])) {
            $qualScores = $rs['qualifying'];
        } elseif (!$hasRoundStore || count($finalScores) === 0) {
            $qualScores = is_array($db['scores'][$regId] ?? null) ? $db['scores'][$regId] : [];
        } else {
            $qualScores = [];
        }
        $baseItems[] = [
            'reg' => $reg,
            'idx' => $idx,
            'isAbsent' => $isAbsent,
            'qualCalc' => calcPhpNormalizedAvg100($qualScores, $excludedForReg),
        ];
    }
    $qualifyingRanked = array_values(array_filter($baseItems, static function ($it) {
        return !$it['isAbsent'] && $it['qualCalc']['judgeCount'] > 0;
    }));
    usort($qualifyingRanked, static function ($a, $b) {
        if ($b['qualCalc']['average100'] !== $a['qualCalc']['average100']) {
            return ($b['qualCalc']['average100'] > $a['qualCalc']['average100']) ? 1 : -1;
        }
        return $a['idx'] <=> $b['idx'];
    });
    $qRankMap = [];
    foreach ($qualifyingRanked as $qIdx => $it) {
        $qRankMap[(string)$it['reg']['id']] = $qIdx + 1;
    }
    return $qRankMap;
}

function normalizePhpFinalistLimit($raw): int
{
    $n = (int)$raw;
    if ($n === 5 || $n === 7 || $n === 10) {
        return $n;
    }
    return 10;
}

function getPhpFinalistLimit(array $db, string $compId, string $level): int
{
    $normLevel = trim($level);
    $meta = $db['evalMeta'][$compId . '__' . $normLevel]
        ?? ($db['evalMeta'][$compId . '__' . $level] ?? null);
    if (!is_array($meta)) {
        return 10;
    }
    return normalizePhpFinalistLimit($meta['finalistLimit'] ?? 10);
}

function computePhpTop5Ties(array $db, string $compId, string $level): array
{
    $normLevel = trim($level);
    $levelRegs = [];
    foreach (($db['registrations'] ?? []) as $r) {
        if (($r['competitionId'] ?? '') === $compId && trim((string)($r['level'] ?? '')) === $normLevel) {
            $levelRegs[] = $r;
        }
    }
    $isTwoRound = ($compId === 'comp-3' || $compId === 'comp-4');
    $finalistLimit = $isTwoRound ? getPhpFinalistLimit($db, $compId, $normLevel) : 10;
    $isDharmaQuiz = ($compId === 'comp-7');
    $scoredEntries = [];
    $pendingCount = 0;
    $missingFinalCount = 0;

    if (!$isTwoRound) {
        $items = [];
        foreach ($levelRegs as $idx => $reg) {
            $regId = (string)($reg['id'] ?? '');
            if (!empty($db['absentRegs'][$regId])) {
                continue;
            }
            $excludedForReg = buildPhpExcludedJudgesForReg($db, $reg);
            $rawScores = is_array($db['scores'][$regId] ?? null) ? $db['scores'][$regId] : [];
            $filtered = [];
            foreach ($rawScores as $jid => $val) {
                $jidStr = (string)$jid;
                if (!empty($excludedForReg[$jidStr])) {
                    continue;
                }
                $filtered[$jidStr] = $val;
            }
            if ($isDharmaQuiz) {
                $firstVal = null;
                foreach ($filtered as $v) {
                    if (is_numeric($v) && !is_nan((float)$v)) {
                        $firstVal = round((float)$v, 2);
                        break;
                    }
                }
                if ($firstVal === null) {
                    $pendingCount++;
                    continue;
                }
                $items[] = ['reg' => $reg, 'idx' => $idx, 'score' => $firstVal];
            } else {
                $calc = calcPhpNormalizedAvg100($filtered, $excludedForReg);
                if ($calc['judgeCount'] === 0) {
                    $pendingCount++;
                    continue;
                }
                $items[] = ['reg' => $reg, 'idx' => $idx, 'score' => $calc['average100']];
            }
        }
        usort($items, static function ($a, $b) {
            if ($b['score'] !== $a['score']) {
                return ($b['score'] > $a['score']) ? 1 : -1;
            }
            return $a['idx'] <=> $b['idx'];
        });
        foreach ($items as $it) {
            $scoredEntries[] = ['reg' => $it['reg'], 'score' => $it['score']];
        }
    } else {
        $baseItems = [];
        foreach ($levelRegs as $idx => $reg) {
            $regId = (string)($reg['id'] ?? '');
            $isAbsent = !empty($db['absentRegs'][$regId]);
            $excludedForReg = buildPhpExcludedJudgesForReg($db, $reg);
            $rs = is_array($db['roundScores'][$regId] ?? null) ? $db['roundScores'][$regId] : [];
            $finalScores = $isAbsent ? [] : (is_array($rs['final'] ?? null) ? $rs['final'] : []);
            $hasRoundStore = isset($db['roundScores'][$regId]) && is_array($db['roundScores'][$regId]);
            if ($isAbsent) {
                $qualScores = [];
            } elseif (isset($rs['qualifying']) && is_array($rs['qualifying'])) {
                $qualScores = $rs['qualifying'];
            } elseif (!$hasRoundStore || count($finalScores) === 0) {
                $qualScores = is_array($db['scores'][$regId] ?? null) ? $db['scores'][$regId] : [];
            } else {
                $qualScores = [];
            }
            $baseItems[] = [
                'reg' => $reg,
                'idx' => $idx,
                'isAbsent' => $isAbsent,
                'qualCalc' => calcPhpNormalizedAvg100($qualScores, $excludedForReg),
                'finalCalc' => calcPhpNormalizedAvg100($finalScores, $excludedForReg),
            ];
        }
        $qualifyingRanked = array_values(array_filter($baseItems, static function ($it) {
            return !$it['isAbsent'] && $it['qualCalc']['judgeCount'] > 0;
        }));
        usort($qualifyingRanked, static function ($a, $b) {
            if ($b['qualCalc']['average100'] !== $a['qualCalc']['average100']) {
                return ($b['qualCalc']['average100'] > $a['qualCalc']['average100']) ? 1 : -1;
            }
            return $a['idx'] <=> $b['idx'];
        });
        $qRankMap = [];
        foreach ($qualifyingRanked as $qIdx => $it) {
            $qRankMap[(string)$it['reg']['id']] = $qIdx + 1;
        }
        $hasAnyQual = count($qualifyingRanked) > 0;

        $finalTop10 = [];
        $qualRest = [];
        foreach ($baseItems as $it) {
            if ($it['isAbsent']) {
                continue;
            }
            $hasQual = $it['qualCalc']['judgeCount'] > 0;
            $hasFinal = $it['finalCalc']['judgeCount'] > 0;
            if (!$hasQual && !$hasFinal) {
                $pendingCount++;
                continue;
            }
            $regId = (string)$it['reg']['id'];
            $qRank = $qRankMap[$regId] ?? null;
            $isTop10 = ($qRank !== null && $qRank <= $finalistLimit) || (!$hasAnyQual && $hasFinal);
            if ($isTop10) {
                $finalTop10[] = [
                    'reg' => $it['reg'],
                    'idx' => $it['idx'],
                    'score' => $hasFinal ? $it['finalCalc']['average100'] : $it['qualCalc']['average100'],
                    'qualAvg' => $it['qualCalc']['average100'],
                    'hasFinal' => $hasFinal ? 1 : 0,
                ];
            } else {
                $qualRest[] = [
                    'reg' => $it['reg'],
                    'idx' => $it['idx'],
                    'score' => $it['qualCalc']['average100'],
                ];
            }
        }
        $someFinalScored = false;
        foreach ($finalTop10 as $ftIt) {
            if (!empty($ftIt['hasFinal'])) {
                $someFinalScored = true;
                break;
            }
        }
        if ($someFinalScored) {
            foreach ($finalTop10 as $ftIt) {
                if (empty($ftIt['hasFinal'])) {
                    $missingFinalCount++;
                }
            }
        }
        usort($finalTop10, static function ($a, $b) {
            if ($b['hasFinal'] !== $a['hasFinal']) {
                return $b['hasFinal'] <=> $a['hasFinal'];
            }
            if ($b['score'] !== $a['score']) {
                return ($b['score'] > $a['score']) ? 1 : -1;
            }
            if ($b['qualAvg'] !== $a['qualAvg']) {
                return ($b['qualAvg'] > $a['qualAvg']) ? 1 : -1;
            }
            return $a['idx'] <=> $b['idx'];
        });
        usort($qualRest, static function ($a, $b) {
            if ($b['score'] !== $a['score']) {
                return ($b['score'] > $a['score']) ? 1 : -1;
            }
            return $a['idx'] <=> $b['idx'];
        });
        foreach (array_merge($finalTop10, $qualRest) as $it) {
            $scoredEntries[] = ['reg' => $it['reg'], 'score' => $it['score']];
        }
    }

    $schoolNameMap = [];
    foreach (($db['schools'] ?? []) as $s) {
        $schoolNameMap[(string)($s['id'] ?? '')] = (string)($s['name'] ?? 'ไม่ระบุโรงเรียน');
    }

    $groups = [];
    foreach ($scoredEntries as $idx => $entry) {
        $scoreText = number_format((float)$entry['score'], 2, '.', '');
        $schId = (string)($entry['reg']['schoolId'] ?? '');
        $schName = $schoolNameMap[$schId] ?? 'ไม่ระบุโรงเรียน';
        if (!isset($groups[$scoreText])) {
            $groups[$scoreText] = [
                'scoreText' => $scoreText,
                'firstIdx' => $idx,
                'count' => 1,
                'schoolNames' => [$schName],
            ];
        } else {
            $groups[$scoreText]['count']++;
            $groups[$scoreText]['schoolNames'][] = $schName;
        }
    }

    $tieParts = [];
    foreach ($groups as $grp) {
        if ($grp['count'] >= 2 && $grp['firstIdx'] < 5) {
            $tieParts[] = 'คะแนน ' . $grp['scoreText'] . ' (' . implode(', ', $grp['schoolNames']) . ')';
        }
    }
    return [
        'hasTop5Tie' => count($tieParts) > 0,
        'summaryText' => implode('; ', $tieParts),
        'totalRegs' => count($levelRegs),
        'pendingCount' => $pendingCount,
        'missingFinalCount' => $missingFinalCount,
        'finalistLimit' => $finalistLimit,
    ];
}

function getPhpRankedEntryForRegistration(array $db, string $regId): ?array
{
    $targetReg = null;
    foreach (($db['registrations'] ?? []) as $r) {
        if ((string)($r['id'] ?? '') === $regId) {
            $targetReg = $r;
            break;
        }
    }
    if ($targetReg === null || !empty($db['absentRegs'][$regId])) {
        return null;
    }

    $compId = (string)($targetReg['competitionId'] ?? '');
    $normLevel = trim((string)($targetReg['level'] ?? ''));
    $levelRegs = [];
    foreach (($db['registrations'] ?? []) as $r) {
        if (($r['competitionId'] ?? '') === $compId && trim((string)($r['level'] ?? '')) === $normLevel) {
            $levelRegs[] = $r;
        }
    }

    $isTwoRound = ($compId === 'comp-3' || $compId === 'comp-4');
    $finalistLimit = $isTwoRound ? getPhpFinalistLimit($db, $compId, $normLevel) : 10;
    $isDharmaQuiz = ($compId === 'comp-7');

    if (!$isTwoRound) {
        $items = [];
        foreach ($levelRegs as $idx => $reg) {
            $rId = (string)($reg['id'] ?? '');
            if ($rId === '' || !empty($db['absentRegs'][$rId])) {
                continue;
            }
            $excludedForReg = buildPhpExcludedJudgesForReg($db, $reg);
            $rawScores = is_array($db['scores'][$rId] ?? null) ? $db['scores'][$rId] : [];
            $filtered = [];
            foreach ($rawScores as $jid => $val) {
                $jidStr = (string)$jid;
                if (!empty($excludedForReg[$jidStr])) {
                    continue;
                }
                $filtered[$jidStr] = $val;
            }
            if ($isDharmaQuiz) {
                $resolvedScore = null;
                foreach ($filtered as $v) {
                    if (is_numeric($v) && !is_nan((float)$v)) {
                        $resolvedScore = round((float)$v, 2);
                        break;
                    }
                }
                if ($resolvedScore === null) {
                    $sheetScore = $db['dharmaQuizSheets'][$rId]['score'] ?? null;
                    if (is_numeric($sheetScore) && !is_nan((float)$sheetScore)) {
                        $resolvedScore = round((float)$sheetScore, 2);
                    }
                }
                if ($resolvedScore === null) {
                    continue;
                }
                $items[] = ['reg' => $reg, 'idx' => $idx, 'score' => $resolvedScore];
            } else {
                $calc = calcPhpNormalizedAvg100($filtered, $excludedForReg);
                if ($calc['judgeCount'] === 0) {
                    continue;
                }
                $items[] = ['reg' => $reg, 'idx' => $idx, 'score' => $calc['average100']];
            }
        }
        usort($items, static function ($a, $b) {
            if ($b['score'] !== $a['score']) {
                return ($b['score'] > $a['score']) ? 1 : -1;
            }
            return $a['idx'] <=> $b['idx'];
        });
        foreach ($items as $idx => $it) {
            if ((string)($it['reg']['id'] ?? '') === $regId) {
                return ['reg' => $it['reg'], 'rankNum' => $idx + 1, 'score' => $it['score']];
            }
        }
        return null;
    }

    $baseItems = [];
    foreach ($levelRegs as $idx => $reg) {
        $rId = (string)($reg['id'] ?? '');
        $isAbsent = !empty($db['absentRegs'][$rId]);
        $excludedForReg = buildPhpExcludedJudgesForReg($db, $reg);
        $rs = is_array($db['roundScores'][$rId] ?? null) ? $db['roundScores'][$rId] : [];
        $finalScores = $isAbsent ? [] : (is_array($rs['final'] ?? null) ? $rs['final'] : []);
        $hasRoundStore = isset($db['roundScores'][$rId]) && is_array($db['roundScores'][$rId]);
        if ($isAbsent) {
            $qualScores = [];
        } elseif (isset($rs['qualifying']) && is_array($rs['qualifying'])) {
            $qualScores = $rs['qualifying'];
        } elseif (!$hasRoundStore || count($finalScores) === 0) {
            $qualScores = is_array($db['scores'][$rId] ?? null) ? $db['scores'][$rId] : [];
        } else {
            $qualScores = [];
        }
        $baseItems[] = [
            'reg' => $reg,
            'idx' => $idx,
            'isAbsent' => $isAbsent,
            'qualCalc' => calcPhpNormalizedAvg100($qualScores, $excludedForReg),
            'finalCalc' => calcPhpNormalizedAvg100($finalScores, $excludedForReg),
        ];
    }

    $qualifyingRanked = array_values(array_filter($baseItems, static function ($it) {
        return !$it['isAbsent'] && $it['qualCalc']['judgeCount'] > 0;
    }));
    usort($qualifyingRanked, static function ($a, $b) {
        if ($b['qualCalc']['average100'] !== $a['qualCalc']['average100']) {
            return ($b['qualCalc']['average100'] > $a['qualCalc']['average100']) ? 1 : -1;
        }
        return $a['idx'] <=> $b['idx'];
    });
    $qRankMap = [];
    foreach ($qualifyingRanked as $qIdx => $it) {
        $qRankMap[(string)$it['reg']['id']] = $qIdx + 1;
    }
    $hasAnyQual = count($qualifyingRanked) > 0;

    $finalTop10 = [];
    $qualRest = [];
    foreach ($baseItems as $it) {
        if ($it['isAbsent']) {
            continue;
        }
        $hasQual = $it['qualCalc']['judgeCount'] > 0;
        $hasFinal = $it['finalCalc']['judgeCount'] > 0;
        if (!$hasQual && !$hasFinal) {
            continue;
        }
        $rId = (string)$it['reg']['id'];
        $qRank = $qRankMap[$rId] ?? null;
        $isTop10 = ($qRank !== null && $qRank <= $finalistLimit) || (!$hasAnyQual && $hasFinal);
        if ($isTop10) {
            $finalTop10[] = [
                'reg' => $it['reg'],
                'idx' => $it['idx'],
                'score' => $hasFinal ? $it['finalCalc']['average100'] : $it['qualCalc']['average100'],
                'qualAvg' => $it['qualCalc']['average100'],
                'hasFinal' => $hasFinal ? 1 : 0,
            ];
        } else {
            $qualRest[] = [
                'reg' => $it['reg'],
                'idx' => $it['idx'],
                'score' => $it['qualCalc']['average100'],
            ];
        }
    }
    usort($finalTop10, static function ($a, $b) {
        if ($b['hasFinal'] !== $a['hasFinal']) {
            return $b['hasFinal'] <=> $a['hasFinal'];
        }
        if ($b['score'] !== $a['score']) {
            return ($b['score'] > $a['score']) ? 1 : -1;
        }
        if ($b['qualAvg'] !== $a['qualAvg']) {
            return ($b['qualAvg'] > $a['qualAvg']) ? 1 : -1;
        }
        return $a['idx'] <=> $b['idx'];
    });
    usort($qualRest, static function ($a, $b) {
        if ($b['score'] !== $a['score']) {
            return ($b['score'] > $a['score']) ? 1 : -1;
        }
        return $a['idx'] <=> $b['idx'];
    });
    $combined = array_merge($finalTop10, $qualRest);
    foreach ($combined as $idx => $it) {
        if ((string)($it['reg']['id'] ?? '') === $regId) {
            return ['reg' => $it['reg'], 'rankNum' => $idx + 1, 'score' => $it['score']];
        }
    }
    return null;
}

function recordPhpDailyVisitorIfNew(string $visitorId, string $todayStr): bool
{
    ensureStorageDirs();
    $filePath = DATA_DIR . DIRECTORY_SEPARATOR . 'visitor_daily.json';
    $fp = @fopen($filePath, 'c+');
    if (!$fp) {
        return false;
    }
    flock($fp, LOCK_EX);
    $raw = stream_get_contents($fp);
    $decoded = json_decode((string)$raw, true);
    $data = is_array($decoded) ? $decoded : [];
    $savedDate = trim((string)($data['date'] ?? ''));
    $idsMap = ($savedDate === $todayStr && is_array($data['ids'] ?? null)) ? $data['ids'] : [];
    if (isset($idsMap[$visitorId])) {
        flock($fp, LOCK_UN);
        fclose($fp);
        return false;
    }
    $idsMap[$visitorId] = 1;
    if (count($idsMap) > 50000) {
        $idsMap = array_slice($idsMap, -25000, 25000, true);
    }
    $next = ['date' => $todayStr, 'ids' => $idsMap];
    rewind($fp);
    ftruncate($fp, 0);
    fwrite($fp, json_encode($next, JSON_UNESCAPED_UNICODE));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return true;
}

function normalizeUploadCategory(string $category): string
{
    $clean = strtolower(trim($category));
    return in_array($clean, UPLOAD_CATEGORIES, true) ? $clean : 'students';
}

function isSafeLocalUploadPath(string $path): bool
{
    return (bool)preg_match('/^uploads\/(?:(?:students|coaches|judges|backgrounds|announcements)\/)?[a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp|mp4|webm|mov|m4v)$/i', trim($path));
}

function saveValidatedBinaryImage(string $binary, string $category = 'students', string $prefix = 'img'): string
{
    if ($binary === '' || strlen($binary) > 6 * 1024 * 1024) {
        return '';
    }
    $info = @getimagesizefromstring($binary);
    if ($info === false || empty($info['mime'])) {
        return '';
    }
    $mimeToExt = [
        'image/png' => 'png',
        'image/jpeg' => 'jpg',
        'image/gif' => 'gif',
        'image/webp' => 'webp',
    ];
    $ext = $mimeToExt[$info['mime']] ?? '';
    if ($ext === '') {
        return '';
    }

    ensureStorageDirs();
    $cat = normalizeUploadCategory($category);
    $safePrefix = preg_replace('/[^a-z0-9_\-]/i', '', $prefix) ?: 'img';
    $filename = $safePrefix . '_' . bin2hex(random_bytes(8)) . '.' . $ext;
    $targetPath = UPLOADS_DIR . DIRECTORY_SEPARATOR . $cat . DIRECTORY_SEPARATOR . $filename;
    if (@file_put_contents($targetPath, $binary, LOCK_EX) === false) {
        return '';
    }
    return 'uploads/' . $cat . '/' . $filename;
}

function saveValidatedImageDataUrl(string $dataUrl, string $prefix = 'img', string $category = 'students'): string
{
    $trimmed = trim($dataUrl);
    if ($trimmed === '') {
        return '';
    }
    if (isSafeLocalUploadPath($trimmed)) {
        return $trimmed;
    }
    if (!preg_match('/^data:image\/(png|jpeg|jpg|gif|webp);base64,([A-Za-z0-9+\/=]+)$/i', $trimmed, $matches)) {
        return '';
    }
    $binary = base64_decode($matches[2], true);
    if ($binary === false) {
        return '';
    }
    return saveValidatedBinaryImage($binary, $category, $prefix);
}

function detectPhpDocumentFileType(string $binary): ?array
{
    $len = strlen($binary);
    if ($len === 0 || $len > 15 * 1024 * 1024) {
        return null;
    }
    if ($len >= 5 && strpos(substr($binary, 0, 16), '%PDF-') !== false) {
        return ['ext' => 'pdf', 'mime' => 'application/pdf'];
    }
    $info = @getimagesizefromstring($binary);
    if ($info === false || empty($info['mime'])) {
        return null;
    }
    $mimeToExt = [
        'image/png' => 'png',
        'image/jpeg' => 'jpg',
        'image/gif' => 'gif',
        'image/webp' => 'webp',
    ];
    $ext = $mimeToExt[$info['mime']] ?? '';
    if ($ext === '') {
        return null;
    }
    return ['ext' => $ext, 'mime' => $info['mime']];
}

function sanitizePhpDownloadFilename(string $rawName, string $fallbackBase, string $ext): string
{
    $stripped = str_replace(["\r", "\n", "\0", '/', '\\'], ' ', trim($rawName));
    $stripped = preg_replace('/[<>:"|?*]+/', '', $stripped) ?? '';
    $stripped = trim(preg_replace('/\s+/', ' ', $stripped) ?? '');
    if ($stripped === '') {
        $stripped = $fallbackBase . '.' . $ext;
    }
    if (!preg_match('/\.' . preg_quote($ext, '/') . '$/i', $stripped)) {
        $stripped .= '.' . $ext;
    }
    return function_exists('mb_substr') ? mb_substr($stripped, 0, 140, 'UTF-8') : substr($stripped, 0, 140);
}

function saveValidatedBinaryDocument(string $binary, string $docKey): ?array
{
    $detected = detectPhpDocumentFileType($binary);
    if ($detected === null) {
        return null;
    }
    ensureStorageDirs();
    $safeKey = preg_replace('/[^a-z0-9_\-]/i', '', $docKey) ?: 'doc';
    $filename = 'doc_' . $safeKey . '_' . bin2hex(random_bytes(8)) . '.' . $detected['ext'];
    $targetDir = UPLOADS_DIR . DIRECTORY_SEPARATOR . 'documents';
    if (!is_dir($targetDir)) {
        @mkdir($targetDir, 0755, true);
    }
    $targetPath = $targetDir . DIRECTORY_SEPARATOR . $filename;
    if (@file_put_contents($targetPath, $binary, LOCK_EX) === false) {
        return null;
    }
    return [
        'fileUrl' => 'uploads/documents/' . $filename,
        'ext' => $detected['ext'],
        'mimeType' => $detected['mime'],
        'fileSize' => strlen($binary),
    ];
}

function detectPhpVideoFileType(string $binary): ?array
{
    $len = strlen($binary);
    if ($len < 12 || $len > 50 * 1024 * 1024) {
        return null;
    }
    if (ord($binary[0]) === 0x1A && ord($binary[1]) === 0x45 && ord($binary[2]) === 0xDF && ord($binary[3]) === 0xA3) {
        return ['ext' => 'webm', 'mime' => 'video/webm'];
    }
    if (substr($binary, 4, 4) === 'ftyp') {
        $brand = substr($binary, 8, 4);
        if ($brand === 'qt  ') {
            return ['ext' => 'mov', 'mime' => 'video/quicktime'];
        }
        if ($brand === 'M4V ') {
            return ['ext' => 'm4v', 'mime' => 'video/x-m4v'];
        }
        return ['ext' => 'mp4', 'mime' => 'video/mp4'];
    }
    return null;
}

function saveValidatedBinaryVideo(string $binary): ?array
{
    $detected = detectPhpVideoFileType($binary);
    if ($detected === null) {
        return null;
    }
    ensureStorageDirs();
    $filename = 'annv_' . bin2hex(random_bytes(8)) . '.' . $detected['ext'];
    $targetDir = UPLOADS_DIR . DIRECTORY_SEPARATOR . 'announcements';
    if (!is_dir($targetDir)) {
        @mkdir($targetDir, 0755, true);
    }
    $targetPath = $targetDir . DIRECTORY_SEPARATOR . $filename;
    if (@file_put_contents($targetPath, $binary, LOCK_EX) === false) {
        return null;
    }
    return [
        'fileUrl' => 'uploads/announcements/' . $filename,
        'ext' => $detected['ext'],
        'mimeType' => $detected['mime'],
        'fileSize' => strlen($binary),
    ];
}

function collectPhpActiveUploads(array $db): array
{
    $active = [];
    $add = static function ($val) use (&$active): void {
        if (!is_string($val)) {
            return;
        }
        $trimmed = ltrim(trim($val), '/');
        if ($trimmed !== '' && strpos($trimmed, 'uploads/') === 0) {
            $active[$trimmed] = true;
        }
    };
    foreach (($db['backgrounds'] ?? []) as $u) {
        $add($u);
    }
    foreach (($db['documents'] ?? []) as $doc) {
        if (is_array($doc)) {
            $add($doc['fileUrl'] ?? '');
        }
    }
    foreach (($db['announcementBoard']['items'] ?? []) as $ann) {
        if (is_array($ann)) {
            $add($ann['mediaUrl'] ?? '');
        }
    }
    foreach (($db['judges'] ?? []) as $j) {
        if (is_array($j)) {
            $add($j['photoUrl'] ?? '');
        }
    }
    foreach (($db['organizingCommittee'] ?? []) as $oc) {
        if (is_array($oc)) {
            $add($oc['photoUrl'] ?? '');
        }
    }
    foreach (($db['registrations'] ?? []) as $r) {
        if (!is_array($r)) {
            continue;
        }
        foreach (($r['students'] ?? []) as $st) {
            if (is_array($st)) {
                $add($st['photoUrl'] ?? '');
            }
        }
        foreach (($r['coaches'] ?? []) as $co) {
            if (is_array($co)) {
                $add($co['photoUrl'] ?? '');
            }
        }
    }
    return $active;
}

function extractPhpUploadCategoryFromPath(string $path): ?string
{
    $trimmed = ltrim(trim($path), '/');
    if (!preg_match('/^uploads\/(students|coaches|judges|backgrounds|announcements)\/[a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp|mp4|webm|mov|m4v)$/i', $trimmed, $m)) {
        return null;
    }
    return strtolower($m[1]);
}

function isPhpRoleAllowedForImageCategory(string $role, string $category): bool
{
    if ($category === 'backgrounds' || $category === 'announcements') {
        return $role === 'admin';
    }
    if ($category === 'judges') {
        return $role === 'admin' || $role === 'judge';
    }
    if ($category === 'students' || $category === 'coaches') {
        return in_array($role, ['admin', 'manager', 'registrar', 'school'], true);
    }
    return false;
}

function deleteLocalUploadIfUnused(string $path, array $db): void
{
    $trimmed = ltrim(trim($path), '/');
    if (!preg_match('/^uploads\/(?:(students|coaches|judges|backgrounds|documents|announcements)\/)?([a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp|pdf|mp4|webm|mov|m4v))$/i', $trimmed, $m)) {
        return;
    }
    $active = collectPhpActiveUploads($db);
    if (isset($active[$trimmed])) {
        return;
    }
    $subDir = !empty($m[1]) ? (strtolower($m[1]) . DIRECTORY_SEPARATOR) : '';
    $full = realpath(UPLOADS_DIR . DIRECTORY_SEPARATOR . $subDir . basename($m[2]));
    $baseReal = realpath(UPLOADS_DIR);
    if ($full !== false && $baseReal !== false && strpos($full, $baseReal . DIRECTORY_SEPARATOR) === 0 && is_file($full)) {
        @unlink($full);
    }
}

function prunePhpOrphanPersonUploads(array $db, int $graceSeconds = 1800, bool $includeAllCategories = false): int
{
    $active = collectPhpActiveUploads($db);
    $cats = $includeAllCategories
        ? ['students', 'coaches', 'judges', 'backgrounds', 'documents', 'announcements']
        : ['students', 'coaches', 'judges'];
    $baseReal = realpath(UPLOADS_DIR);
    if ($baseReal === false) {
        return 0;
    }
    $now = time();
    $removed = 0;
    foreach ($cats as $cat) {
        $dirPath = realpath(UPLOADS_DIR . DIRECTORY_SEPARATOR . $cat);
        if ($dirPath === false || strpos($dirPath, $baseReal . DIRECTORY_SEPARATOR) !== 0 || !is_dir($dirPath)) {
            continue;
        }
        $entries = @scandir($dirPath);
        if (!is_array($entries)) {
            continue;
        }
        foreach ($entries as $name) {
            if ($name === '.' || $name === '..') {
                continue;
            }
            $full = realpath($dirPath . DIRECTORY_SEPARATOR . $name);
            if ($full === false || strpos($full, $dirPath . DIRECTORY_SEPARATOR) !== 0 || !is_file($full)) {
                continue;
            }
            $rel = 'uploads/' . $cat . '/' . $name;
            if (isset($active[$rel])) {
                continue;
            }
            if ($graceSeconds > 0) {
                $mtime = @filemtime($full);
                if ($mtime !== false && ($now - $mtime) < $graceSeconds) {
                    continue;
                }
            }
            if (@unlink($full)) {
                $removed += 1;
            }
        }
    }
    return $removed;
}

function safeStrLen(string $val): int
{
    return function_exists('mb_strlen') ? mb_strlen($val, 'UTF-8') : strlen($val);
}

function collectRegUploadPaths(array $reg): array
{
    $paths = [];
    foreach ($reg['students'] ?? [] as $s) {
        if (!empty($s['photoUrl']) && is_string($s['photoUrl'])) {
            $paths[] = $s['photoUrl'];
        }
    }
    foreach ($reg['coaches'] ?? [] as $c) {
        if (is_array($c) && !empty($c['photoUrl']) && is_string($c['photoUrl'])) {
            $paths[] = $c['photoUrl'];
        }
    }
    return $paths;
}

function persistDbOrFail(array $db): void
{
    if (!saveDb($db)) {
        jsonResponse(500, ['ok' => false, 'error' => 'ไม่สามารถบันทึกข้อมูลลงโฟลเดอร์ data/ ได้ กรุณาตรวจสอบสิทธิ์เขียนไฟล์ (755/775)']);
    }
    invalidatePhpPublicBootstrapCache();
}

function persistDbKeepPublicCache(array $db): void
{
    if (!saveDb($db)) {
        jsonResponse(500, ['ok' => false, 'error' => 'ไม่สามารถบันทึกข้อมูลลงโฟลเดอร์ data/ ได้ กรุณาตรวจสอบสิทธิ์เขียนไฟล์ (755/775)']);
    }
}

$action = (string)($_GET['action'] ?? '');
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

// Fast path: serve unauthenticated public bootstrap from 8s disk cache before opening DB
if ($method === 'GET' && ($action === 'bootstrap' || $action === '')) {
    $rawChatToken = trim((string)($_SERVER['HTTP_X_CHAT_TOKEN'] ?? ($_GET['chatToken'] ?? '')));
    if (currentRole() === 'guest' && $rawChatToken === '') {
        $cachePaths = getPhpPublicBootstrapCachePaths();
        $cacheTtlSec = 12;
        if (is_file($cachePaths['json'])) {
            $age = time() - (int)@filemtime($cachePaths['json']);
            if ($age >= 0 && $age < $cacheTtlSec) {
                $cachedJson = @file_get_contents($cachePaths['json']);
                if (is_string($cachedJson) && $cachedJson !== '') {
                    $etag = 'W/"' . substr(sha1($cachedJson), 0, 16) . '"';
                    header('Cache-Control: public, max-age=5, stale-while-revalidate=10');
                    header('ETag: ' . $etag);
                    header('Vary: Accept-Encoding');
                    header('X-Cache: HIT');
                    @session_write_close();
                    if (trim((string)($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) {
                        http_response_code(304);
                        exit;
                    }
                    $cachedGz = is_file($cachePaths['gz']) ? @file_get_contents($cachePaths['gz']) : false;
                    sendCompressedJsonBody(200, $cachedJson, is_string($cachedGz) ? $cachedGz : null);
                }
            }
        }
    }
}

$db = loadDb();

if ($method === 'GET' && ($action === 'bootstrap' || $action === '')) {
    $rawChatToken = trim((string)($_SERVER['HTTP_X_CHAT_TOKEN'] ?? ($_GET['chatToken'] ?? '')));
    $isPublicGuest = (currentRole() === 'guest' && $rawChatToken === '');
    $payload = buildClientPayload($db, $_SESSION['auth'], $rawChatToken);
    @session_write_close();
    if ($isPublicGuest) {
        $json = (string)json_encode(['ok' => true, 'state' => $payload], JSON_UNESCAPED_UNICODE);
        $etag = 'W/"' . substr(sha1($json), 0, 16) . '"';
        $gzData = (function_exists('gzencode') && strlen($json) >= 1024) ? gzencode($json, 3) : false;
        $cachePaths = getPhpPublicBootstrapCachePaths();
        $suffix = bin2hex(random_bytes(4));
        $tmpJson = $cachePaths['json'] . '.' . $suffix . '.tmp';
        if (@file_put_contents($tmpJson, $json, LOCK_EX) !== false) {
            @rename($tmpJson, $cachePaths['json']);
        }
        if (is_string($gzData) && $gzData !== '') {
            $tmpGz = $cachePaths['gz'] . '.' . $suffix . '.tmp';
            if (@file_put_contents($tmpGz, $gzData, LOCK_EX) !== false) {
                @rename($tmpGz, $cachePaths['gz']);
            }
        }
        header('Cache-Control: public, max-age=5, stale-while-revalidate=10');
        header('ETag: ' . $etag);
        header('Vary: Accept-Encoding');
        header('X-Cache: MISS');
        if (trim((string)($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) {
            http_response_code(304);
            exit;
        }
        sendCompressedJsonBody(200, $json, is_string($gzData) ? $gzData : null);
    }
    header('Cache-Control: no-store');
    jsonResponse(200, ['ok' => true, 'state' => $payload]);
}

function collectPhpEmbeddedUploadsForBackup(array $db): array
{
    $out = [];
    $urls = [];
    foreach (($db['backgrounds'] ?? []) as $u) {
        if (is_string($u) && trim($u) !== '') {
            $urls[trim($u)] = true;
        }
    }
    foreach (($db['documents'] ?? []) as $doc) {
        if (is_array($doc) && !empty($doc['fileUrl']) && is_string($doc['fileUrl'])) {
            $urls[trim($doc['fileUrl'])] = true;
        }
    }
    foreach (($db['announcementBoard']['items'] ?? []) as $ann) {
        if (is_array($ann) && !empty($ann['mediaUrl']) && is_string($ann['mediaUrl'])) {
            $urls[trim($ann['mediaUrl'])] = true;
        }
    }
    foreach (($db['judges'] ?? []) as $j) {
        if (!empty($j['photoUrl']) && is_string($j['photoUrl'])) {
            $urls[trim($j['photoUrl'])] = true;
        }
    }
    foreach (($db['organizingCommittee'] ?? []) as $oc) {
        if (is_array($oc) && !empty($oc['photoUrl']) && is_string($oc['photoUrl'])) {
            $urls[trim($oc['photoUrl'])] = true;
        }
    }
    foreach (($db['registrations'] ?? []) as $r) {
        foreach (($r['students'] ?? []) as $st) {
            if (!empty($st['photoUrl']) && is_string($st['photoUrl'])) {
                $urls[trim($st['photoUrl'])] = true;
            }
        }
        foreach (($r['coaches'] ?? []) as $co) {
            if (is_array($co) && !empty($co['photoUrl']) && is_string($co['photoUrl'])) {
                $urls[trim($co['photoUrl'])] = true;
            }
        }
    }

    $mimeByExt = [
        'png' => 'image/png',
        'jpg' => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'gif' => 'image/gif',
        'webp' => 'image/webp',
        'pdf' => 'application/pdf',
    ];
    $baseReal = realpath(UPLOADS_DIR);
    if ($baseReal === false) {
        return $out;
    }

    $totalBytes = 0;
    $maxEmbedBytes = 32 * 1024 * 1024;
    foreach (array_keys($urls) as $rawUrl) {
        if (!preg_match('/^\/?uploads\/(?:(students|coaches|judges|backgrounds|documents|announcements)\/)?([a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i', $rawUrl, $m)) {
            continue;
        }
        $sub = !empty($m[1]) ? strtolower($m[1]) : '';
        $file = basename($m[2]);
        $candidate = $sub !== ''
            ? (UPLOADS_DIR . DIRECTORY_SEPARATOR . $sub . DIRECTORY_SEPARATOR . $file)
            : (UPLOADS_DIR . DIRECTORY_SEPARATOR . $file);
        $full = realpath($candidate);
        if ($full === false || strpos($full, $baseReal . DIRECTORY_SEPARATOR) !== 0 || !is_file($full)) {
            continue;
        }
        $sz = (int)@filesize($full);
        if ($sz <= 0 || $sz > 15 * 1024 * 1024 || ($totalBytes + $sz) > $maxEmbedBytes) {
            continue;
        }
        $bin = @file_get_contents($full);
        if ($bin === false) {
            continue;
        }
        $ext = strtolower($m[3]);
        $mime = $mimeByExt[$ext] ?? 'application/octet-stream';
        $normKey = $sub !== '' ? ('uploads/' . $sub . '/' . $file) : ('uploads/' . $file);
        $out[$normKey] = 'data:' . $mime . ';base64,' . base64_encode($bin);
        $totalBytes += $sz;
    }
    return $out;
}

function restorePhpEmbeddedUploadEntry(string $rawKey, string $dataUrl): void
{
    if (!preg_match('/^\/?uploads\/(?:(students|coaches|judges|backgrounds|documents|announcements)\/)?([a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i', trim($rawKey), $m)) {
        return;
    }
    if (!preg_match('/^data:(application\/pdf|image\/(?:png|jpeg|jpg|gif|webp));base64,([A-Za-z0-9+\/=]+)$/i', trim($dataUrl), $dm)) {
        return;
    }
    $binary = base64_decode($dm[2], true);
    if ($binary === false || $binary === '' || strlen($binary) > 15 * 1024 * 1024) {
        return;
    }
    $sub = !empty($m[1]) ? strtolower($m[1]) : '';
    if ($sub === 'documents') {
        if (detectPhpDocumentFileType($binary) === null) {
            return;
        }
    } else {
        $info = @getimagesizefromstring($binary);
        if ($info === false || empty($info['mime'])) {
            return;
        }
    }
    ensureStorageDirs();
    $baseReal = realpath(UPLOADS_DIR);
    if ($baseReal === false) {
        return;
    }
    $file = basename($m[2]);
    $targetDir = $sub !== '' ? (UPLOADS_DIR . DIRECTORY_SEPARATOR . $sub) : UPLOADS_DIR;
    if (!is_dir($targetDir)) {
        @mkdir($targetDir, 0755, true);
    }
    $dirReal = realpath($targetDir);
    if ($dirReal === false || ($dirReal !== $baseReal && strpos($dirReal, $baseReal . DIRECTORY_SEPARATOR) !== 0)) {
        return;
    }
    @file_put_contents($dirReal . DIRECTORY_SEPARATOR . $file, $binary, LOCK_EX);
}

function normalizeRestoredPhpImageUrl($raw, string $category = 'students', string $prefix = 'img'): string
{
    $val = trim((string)($raw ?? ''));
    if ($val === '') {
        return '';
    }
    if (preg_match('/^\/?(uploads\/(?:(?:students|coaches|judges|backgrounds)\/)?[a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp))$/i', $val, $m)) {
        return $m[1];
    }
    if (preg_match('/^https?:\/\//i', $val)) {
        return $val;
    }
    if (preg_match('/^data:image\/(png|jpeg|jpg|gif|webp);base64,/i', $val)) {
        return saveValidatedImageDataUrl($val, $prefix, $category);
    }
    return '';
}

if ($method === 'GET' && $action === 'export_backup') {
    requireRoles(['admin']);
    $payload = buildClientPayload($db, $_SESSION['auth']);
    unset($payload['csrfToken']);
    $accountHashes = [
        'schools' => [],
        'judges' => [],
        'judgePins' => [],
        'judgeQrTokens' => [],
        'managers' => [],
        'registrars' => [],
    ];
    foreach (($db['schools'] ?? []) as $s) {
        if (!empty($s['id']) && !empty($s['passwordHash'])) {
            $accountHashes['schools'][(string)$s['id']] = (string)$s['passwordHash'];
        }
    }
    foreach (($db['judges'] ?? []) as $j) {
        if (!empty($j['id']) && !empty($j['passwordHash'])) {
            $accountHashes['judges'][(string)$j['id']] = (string)$j['passwordHash'];
        }
        if (!empty($j['id']) && !empty($j['pinHash'])) {
            $accountHashes['judgePins'][(string)$j['id']] = (string)$j['pinHash'];
        }
        if (!empty($j['id']) && !empty($j['qrToken'])) {
            $accountHashes['judgeQrTokens'][(string)$j['id']] = (string)$j['qrToken'];
        }
    }
    foreach (($db['managers'] ?? []) as $m) {
        if (!empty($m['id']) && !empty($m['passwordHash'])) {
            $accountHashes['managers'][(string)$m['id']] = (string)$m['passwordHash'];
        }
    }
    foreach (($db['registrars'] ?? []) as $r) {
        if (!empty($r['id']) && !empty($r['passwordHash'])) {
            $accountHashes['registrars'][(string)$r['id']] = (string)$r['passwordHash'];
        }
    }
    $payload['backupVersion'] = 2;
    $payload['accountHashes'] = $accountHashes;
    $payload['embeddedUploads'] = collectPhpEmbeddedUploadsForBackup($db);
    $payload['exportedAt'] = date('c');
    @session_write_close();
    header('Content-Disposition: attachment; filename="makhapuja_backup_' . date('Ymd_His') . '.json"');
    http_response_code(200);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

if ($method === 'GET' && $action === 'download_document') {
    $key = trim((string)($_GET['key'] ?? ''));
    if (!in_array($key, DOCUMENT_KEYS, true)) {
        jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบประเภทเอกสารที่ร้องขอ']);
    }
    $doc = $db['documents'][$key] ?? null;
    if (is_array($doc) && array_key_exists('visible', $doc) && !$doc['visible'] && currentRole() !== 'admin') {
        jsonResponse(403, ['ok' => false, 'error' => 'เอกสารรายการนี้ถูกปิดการแสดงผลชั่วคราว']);
    }
    $rawPath = is_array($doc) ? ltrim(trim((string)($doc['fileUrl'] ?? '')), '/') : '';
    if (!preg_match('/^uploads\/documents\/([a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp|pdf))$/i', $rawPath, $m)) {
        jsonResponse(404, ['ok' => false, 'error' => 'ยังไม่มีการอัปโหลดเอกสารรายการนี้']);
    }
    $docsReal = realpath(UPLOADS_DIR . DIRECTORY_SEPARATOR . 'documents');
    $full = ($docsReal !== false) ? realpath($docsReal . DIRECTORY_SEPARATOR . basename($m[1])) : false;
    if ($docsReal === false || $full === false || strpos($full, $docsReal . DIRECTORY_SEPARATOR) !== 0 || !is_file($full)) {
        jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบไฟล์เอกสารบนเซิร์ฟเวอร์']);
    }
    $ext = strtolower($m[2]);
    $mimeMap = [
        'pdf' => 'application/pdf',
        'png' => 'image/png',
        'jpg' => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'gif' => 'image/gif',
        'webp' => 'image/webp',
    ];
    $contentType = trim((string)($doc['mimeType'] ?? '')) ?: ($mimeMap[$ext] ?? 'application/octet-stream');
    $isDownload = (($_GET['download'] ?? '') === '1');
    if ($isDownload && empty($_SERVER['HTTP_RANGE'])) {
        if (!isset($db['documents']) || !is_array($db['documents'])) {
            $db['documents'] = getDefaultDocuments();
        }
        $existingDoc = is_array($db['documents'][$key] ?? null) ? $db['documents'][$key] : $doc;
        $existingDoc['downloadCount'] = max(0, (int)($existingDoc['downloadCount'] ?? 0)) + 1;
        $db['documents'][$key] = $existingDoc;
        persistDbOrFail($db);
    }
    $defaults = getDefaultDocuments();
    $safeName = sanitizePhpDownloadFilename((string)($doc['fileName'] ?? ''), $defaults[$key]['title'], $ext);
    $asciiFallback = 'document_' . $key . '.' . $ext;
    @session_write_close();
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    header('Content-Type: ' . $contentType);
    header('Content-Length: ' . (string)@filesize($full));
    header('Content-Disposition: ' . ($isDownload ? 'attachment' : 'inline') . '; filename="' . $asciiFallback . '"; filename*=UTF-8\'\'' . rawurlencode($safeName));
    readfile($full);
    exit;
}

if ($method === 'POST' && $action === 'track_document_preview') {
    $body = getJsonBody();
    $key = trim((string)($body['key'] ?? ($_GET['key'] ?? '')));
    if (!in_array($key, DOCUMENT_KEYS, true)) {
        jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบประเภทเอกสารที่ร้องขอ']);
    }
    if (!isset($db['documents']) || !is_array($db['documents'])) {
        $db['documents'] = getDefaultDocuments();
    }
    $doc = $db['documents'][$key] ?? null;
    if (!is_array($doc) || trim((string)($doc['fileUrl'] ?? '')) === '') {
        jsonResponse(404, ['ok' => false, 'error' => 'ยังไม่มีการอัปโหลดเอกสารรายการนี้']);
    }
    if (array_key_exists('visible', $doc) && !$doc['visible'] && currentRole() !== 'admin') {
        jsonResponse(403, ['ok' => false, 'error' => 'เอกสารรายการนี้ถูกปิดการแสดงผลชั่วคราว']);
    }
    $nextPreviewCount = max(0, (int)($doc['previewCount'] ?? 0)) + 1;
    $doc['previewCount'] = $nextPreviewCount;
    $db['documents'][$key] = $doc;
    persistDbOrFail($db);
    jsonResponse(200, [
        'ok' => true,
        'key' => $key,
        'previewCount' => $nextPreviewCount,
        'downloadCount' => max(0, (int)($doc['downloadCount'] ?? 0)),
    ]);
}

if ($method === 'GET' && $action === 'dharma_live_sync') {
    requireRoles(['admin', 'manager', 'judge']);
    $role = currentRole();
    $judge = null;
    if ($role === 'judge') {
        $jId = (string)($_SESSION['auth']['judgeId'] ?? '');
        foreach (($db['judges'] ?? []) as $jdg) {
            if (($jdg['id'] ?? '') === $jId) {
                $judge = $jdg;
                break;
            }
        }
    }
    $isAllowed = ($role === 'admin' || $role === 'manager' || ($role === 'judge' && $judge && ($judge['competitionId'] ?? '') === 'comp-7'));
    if (!$isAllowed) {
        jsonResponse(403, ['ok' => false, 'error' => 'เฉพาะกรรมการตอบปัญหาธรรมะ ผู้จัดการแข่งขัน หรือผู้ดูแลระบบเท่านั้น']);
    }
    $claims = loadPhpDharmaClaims();
    @session_write_close();
    $asObj = static function ($v) {
        return (is_array($v) && count($v) === 0) ? new stdClass() : $v;
    };
    jsonResponse(200, [
        'ok' => true,
        'serverTime' => gmdate('c'),
        'dharmaQuizClaims' => $asObj($claims),
        'dharmaQuizSheets' => $asObj($db['dharmaQuizSheets'] ?? []),
        'scores' => $asObj($db['scores'] ?? []),
        'scoreCriteriaDetails' => $asObj($db['scoreCriteriaDetails'] ?? []),
        'checkIns' => $asObj($db['checkIns'] ?? []),
        'absentRegs' => $asObj($db['absentRegs'] ?? []),
        'evalMeta' => $asObj($db['evalMeta'] ?? []),
    ]);
}

if ($method === 'GET' && $action === 'support_chat_fetch') {
    $rawChatToken = (string)($_SERVER['HTTP_X_CHAT_TOKEN'] ?? ($_GET['chatToken'] ?? ''));
    $view = buildPhpSupportChatStateForCaller($db, $_SESSION['auth'], $rawChatToken);
    @session_write_close();
    jsonResponse(200, array_merge(['ok' => true], $view));
}

if ($method !== 'POST') {
    jsonResponse(405, ['ok' => false, 'error' => 'Method not allowed']);
}

verifyCsrf();

if ($action === 'upload_document') {
    requireRoles(['admin']);
    $rawKey = trim((string)($_POST['key'] ?? ''));
    $bodyFallback = [];
    if ($rawKey === '' && empty($_FILES['document'])) {
        $bodyFallback = getJsonBody();
        $rawKey = trim((string)($bodyFallback['key'] ?? ''));
    }
    if (!in_array($rawKey, DOCUMENT_KEYS, true)) {
        jsonResponse(400, ['ok' => false, 'error' => 'ประเภทเอกสารไม่ถูกต้อง']);
    }

    $binary = '';
    $origName = '';
    if (!empty($_FILES['document']) && is_array($_FILES['document'])) {
        $errCode = (int)($_FILES['document']['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($errCode !== UPLOAD_ERR_OK) {
            jsonResponse(400, ['ok' => false, 'error' => 'การอัปโหลดเอกสารไม่สมบูรณ์']);
        }
        $tmpName = (string)($_FILES['document']['tmp_name'] ?? '');
        $size = (int)($_FILES['document']['size'] ?? 0);
        if ($tmpName === '' || !is_uploaded_file($tmpName) || $size <= 0 || $size > 15 * 1024 * 1024) {
            jsonResponse(400, ['ok' => false, 'error' => 'ไฟล์เอกสารไม่ถูกต้องหรือมีขนาดใหญ่เกิน 15 MB']);
        }
        $rawBytes = @file_get_contents($tmpName);
        if ($rawBytes === false) {
            jsonResponse(400, ['ok' => false, 'error' => 'ไม่สามารถอ่านไฟล์เอกสารที่อัปโหลดได้']);
        }
        $binary = $rawBytes;
        $origName = (string)($_FILES['document']['name'] ?? '');
    } else {
        if (count($bodyFallback) === 0) {
            $bodyFallback = getJsonBody();
        }
        $dataUrl = trim((string)($bodyFallback['dataUrl'] ?? ''));
        $origName = trim((string)($bodyFallback['fileName'] ?? ''));
        if (!preg_match('/^data:(?:application\/(?:pdf|x-pdf|octet-stream)|image\/(?:png|jpeg|jpg|gif|webp))?;base64,([A-Za-z0-9+\/=]+)$/i', $dataUrl, $dm)) {
            jsonResponse(400, ['ok' => false, 'error' => 'รูปแบบไฟล์ไม่ถูกต้อง รองรับเฉพาะ PDF, PNG, JPG, GIF หรือ WebP']);
        }
        $decoded = base64_decode($dm[1], true);
        if ($decoded === false) {
            jsonResponse(400, ['ok' => false, 'error' => 'ข้อมูลไฟล์เอกสารไม่ถูกต้อง']);
        }
        $binary = $decoded;
    }

    $saved = saveValidatedBinaryDocument($binary, $rawKey);
    if ($saved === null) {
        jsonResponse(400, ['ok' => false, 'error' => 'รองรับเฉพาะไฟล์ PDF, PNG, JPG, GIF หรือ WebP (ขนาดไม่เกิน 15 MB)']);
    }

    $defaults = getDefaultDocuments();
    $oldUrl = (string)($db['documents'][$rawKey]['fileUrl'] ?? '');
    $currentVisible = array_key_exists('visible', $db['documents'][$rawKey] ?? []) ? (bool)$db['documents'][$rawKey]['visible'] : true;
    $cleanName = sanitizePhpDownloadFilename($origName, $defaults[$rawKey]['title'], $saved['ext']);
    $db['documents'][$rawKey] = [
        'key' => $rawKey,
        'title' => $defaults[$rawKey]['title'],
        'fileUrl' => $saved['fileUrl'],
        'fileName' => $cleanName,
        'mimeType' => $saved['mimeType'],
        'fileSize' => $saved['fileSize'],
        'updatedAt' => date('c'),
        'visible' => $currentVisible,
        'downloadCount' => 0,
        'previewCount' => 0,
    ];
    persistDbOrFail($db);
    if ($oldUrl !== '' && $oldUrl !== $saved['fileUrl']) {
        deleteLocalUploadIfUnused($oldUrl, $db);
    }

    jsonResponse(200, [
        'ok' => true,
        'message' => 'อัปโหลดเอกสาร "' . $defaults[$rawKey]['title'] . '" เรียบร้อยแล้ว',
        'state' => buildClientPayload($db, $_SESSION['auth']),
    ]);
}

if ($action === 'upload_image') {
    $role = currentRole();
    if (!in_array($role, ['admin', 'manager', 'registrar', 'school', 'judge'], true)) {
        jsonResponse(403, ['ok' => false, 'error' => 'กรุณาเข้าสู่ระบบก่อนอัปโหลดรูปภาพ']);
    }
    $rawCategory = (string)($_POST['category'] ?? '');
    $bodyFallback = [];
    if ($rawCategory === '' && empty($_FILES['image'])) {
        $bodyFallback = getJsonBody();
        $rawCategory = (string)($bodyFallback['category'] ?? 'students');
    }
    $category = normalizeUploadCategory($rawCategory);
    if (($category === 'backgrounds' || $category === 'announcements') && $role !== 'admin') {
        jsonResponse(403, ['ok' => false, 'error' => 'เฉพาะผู้ดูแลระบบเท่านั้นที่อัปโหลดภาพในหมวดนี้ได้']);
    }
    if ($category === 'judges' && !in_array($role, ['admin', 'judge'], true)) {
        jsonResponse(403, ['ok' => false, 'error' => 'ไม่มีสิทธิ์อัปโหลดภาพกรรมการ']);
    }
    if (($category === 'students' || $category === 'coaches') && !in_array($role, ['admin', 'manager', 'registrar', 'school'], true)) {
        jsonResponse(403, ['ok' => false, 'error' => 'ไม่มีสิทธิ์อัปโหลดภาพผู้เข้าแข่งขันหรือครูผู้ฝึกสอน']);
    }

    $prefixMap = ['students' => 'stu', 'coaches' => 'coach', 'judges' => 'jdg', 'backgrounds' => 'bg', 'announcements' => 'ann'];
    $prefix = $prefixMap[$category] ?? 'img';

    $savedPath = '';
    if (!empty($_FILES['image']) && is_array($_FILES['image'])) {
        $errCode = (int)($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($errCode !== UPLOAD_ERR_OK) {
            jsonResponse(400, ['ok' => false, 'error' => 'การอัปโหลดไฟล์รูปภาพไม่สมบูรณ์']);
        }
        $tmpName = (string)($_FILES['image']['tmp_name'] ?? '');
        $size = (int)($_FILES['image']['size'] ?? 0);
        if ($tmpName === '' || !is_uploaded_file($tmpName) || $size <= 0 || $size > 6 * 1024 * 1024) {
            jsonResponse(400, ['ok' => false, 'error' => 'ไฟล์รูปภาพไม่ถูกต้องหรือมีขนาดใหญ่เกิน 6 MB']);
        }
        $binary = @file_get_contents($tmpName);
        if ($binary === false) {
            jsonResponse(400, ['ok' => false, 'error' => 'ไม่สามารถอ่านไฟล์รูปภาพที่อัปโหลดได้']);
        }
        $savedPath = saveValidatedBinaryImage($binary, $category, $prefix);
    } else {
        $dataUrl = (string)($bodyFallback['dataUrl'] ?? '');
        $savedPath = saveValidatedImageDataUrl($dataUrl, $prefix, $category);
    }

    $rawReplaceUrl = trim((string)($_POST['replaceUrl'] ?? ($bodyFallback['replaceUrl'] ?? '')));
    if ($savedPath === '') {
        jsonResponse(400, ['ok' => false, 'error' => 'รองรับเฉพาะไฟล์รูปภาพ PNG, JPG, GIF หรือ WebP (ขนาดไม่เกิน 6 MB)']);
    }

    if ($rawReplaceUrl !== '') {
        $normReplace = ltrim($rawReplaceUrl, '/');
        if ($normReplace !== $savedPath && isSafeLocalUploadPath($normReplace)) {
            $replaceCat = extractPhpUploadCategoryFromPath($normReplace);
            if ($replaceCat === $category) {
                deleteLocalUploadIfUnused($normReplace, $db);
            }
        }
    }

    jsonResponse(200, [
        'ok' => true,
        'url' => $savedPath,
        'category' => $category,
        'message' => 'อัปโหลดและจัดเก็บไฟล์รูปภาพลงบนเซิร์ฟเวอร์เรียบร้อยแล้ว',
    ]);
}

if ($action === 'upload_announcement_media') {
    requireRoles(['admin']);
    if (empty($_FILES['media']) || !is_array($_FILES['media'])) {
        jsonResponse(400, ['ok' => false, 'error' => 'ไม่พบไฟล์วีดีโอที่อัปโหลด']);
    }
    $errCode = (int)($_FILES['media']['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
        jsonResponse(400, ['ok' => false, 'error' => 'ขนาดไฟล์เกินขีดจำกัดของเซิร์ฟเวอร์ กรุณาลดขนาดไฟล์หรือระบุลิงก์ YouTube/MP4 (HTTPS)']);
    }
    if ($errCode !== UPLOAD_ERR_OK) {
        jsonResponse(400, ['ok' => false, 'error' => 'การอัปโหลดไฟล์สื่อไม่สมบูรณ์']);
    }
    $tmpName = (string)($_FILES['media']['tmp_name'] ?? '');
    $size = (int)($_FILES['media']['size'] ?? 0);
    if ($tmpName === '' || !is_uploaded_file($tmpName) || $size <= 0 || $size > 50 * 1024 * 1024) {
        jsonResponse(400, ['ok' => false, 'error' => 'ไฟล์วีดีโอต้องมีขนาดไม่เกิน 50 MB']);
    }
    $binary = @file_get_contents($tmpName);
    if ($binary === false) {
        jsonResponse(400, ['ok' => false, 'error' => 'ไม่สามารถอ่านไฟล์วีดีโอที่อัปโหลดได้']);
    }
    $saved = saveValidatedBinaryVideo($binary);
    if ($saved === null) {
        jsonResponse(400, ['ok' => false, 'error' => 'รูปแบบไฟล์วีดีโอไม่ถูกต้อง (รองรับ MP4, WebM, MOV ขนาดไม่เกิน 50 MB)']);
    }
    $rawReplaceUrl = trim((string)($_POST['replaceUrl'] ?? ''));
    if ($rawReplaceUrl !== '') {
        $normReplace = ltrim($rawReplaceUrl, '/');
        if ($normReplace !== $saved['fileUrl'] && isSafeLocalUploadPath($normReplace) && extractPhpUploadCategoryFromPath($normReplace) === 'announcements') {
            deleteLocalUploadIfUnused($normReplace, $db);
        }
    }
    jsonResponse(200, [
        'ok' => true,
        'url' => $saved['fileUrl'],
        'category' => 'announcements',
        'message' => 'อัปโหลดไฟล์วีดีโอประกาศเรียบร้อยแล้ว',
    ]);
}

$body = getJsonBody();

switch ($action) {
    case 'login': {
        $tab = (string)($body['loginTab'] ?? 'school');
        $username = trim((string)($body['username'] ?? ''));
        $password = trim((string)($body['password'] ?? ''));

        if ($username === '' || $password === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบถ้วน']);
        }

        if ($tab === 'admin') {
            $adminCred = $db['adminCredentials'] ?? [];
            $expectedUser = (string)($adminCred['username'] ?? 'admin');
            $hash = (string)($adminCred['passwordHash'] ?? '');
            $legacyPass = (string)($adminCred['password'] ?? '');
            $passOk = ($hash !== '' && password_verify($password, $hash))
                || ($legacyPass !== '' && hash_equals($legacyPass, $password));

            if ($username === $expectedUser && $passOk) {
                session_regenerate_id(true);
                $_SESSION['auth'] = [
                    'role' => 'admin',
                    'userId' => 'admin-01',
                    'displayName' => (string)($adminCred['displayName'] ?? 'ผู้ดูแลระบบ'),
                    'schoolId' => null,
                    'judgeId' => null,
                ];
                jsonResponse(200, [
                    'ok' => true,
                    'message' => 'เข้าสู่ระบบผู้ดูแลระบบสำเร็จ (' . $_SESSION['auth']['displayName'] . ')',
                    'state' => buildClientPayload($db, $_SESSION['auth']),
                ]);
            }
            jsonResponse(401, ['ok' => false, 'error' => 'ชื่อผู้ใช้หรือรหัสผ่านผู้ดูแลระบบไม่ถูกต้อง']);
        }

        if ($tab === 'school') {
            $matched = null;
            foreach ($db['schools'] as $sch) {
                if (trim((string)($sch['schoolCode'] ?? '')) === $username) {
                    $hash = (string)($sch['passwordHash'] ?? '');
                    $legacyPass = (string)($sch['password'] ?? '');
                    $ok = ($hash !== '' && password_verify($password, $hash))
                        || ($legacyPass !== '' && hash_equals($legacyPass, $password));
                    if ($ok) {
                        $matched = $sch;
                        break;
                    }
                }
            }
            if ($matched) {
                session_regenerate_id(true);
                $_SESSION['auth'] = [
                    'role' => 'school',
                    'userId' => (string)$matched['id'],
                    'displayName' => (string)$matched['name'],
                    'schoolId' => (string)$matched['id'],
                    'judgeId' => null,
                ];
                jsonResponse(200, [
                    'ok' => true,
                    'message' => 'ยินดีต้อนรับ ' . $matched['name'],
                    'state' => buildClientPayload($db, $_SESSION['auth']),
                ]);
            }
            jsonResponse(401, ['ok' => false, 'error' => 'รหัสสถานศึกษาหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง']);
        }

        if ($tab === 'judge') {
            $matched = null;
            foreach ($db['judges'] as $jdg) {
                if (trim((string)($jdg['username'] ?? '')) === $username) {
                    $hash = (string)($jdg['passwordHash'] ?? '');
                    $legacyPass = (string)($jdg['password'] ?? '');
                    $ok = ($hash !== '' && password_verify($password, $hash))
                        || ($legacyPass !== '' && hash_equals($legacyPass, $password));
                    if ($ok) {
                        $matched = $jdg;
                        break;
                    }
                }
            }
            if ($matched) {
                $nowIso = gmdate('c');
                $matchedId = (string)$matched['id'];
                foreach ($db['judges'] as $jIdx => $jRow) {
                    if ((string)($jRow['id'] ?? '') === $matchedId) {
                        $db['judges'][$jIdx]['lastLoginAt'] = $nowIso;
                        $db['judges'][$jIdx]['lastLoginMethod'] = 'password';
                        $db['judges'][$jIdx]['loginCount'] = ((int)($jRow['loginCount'] ?? 0)) + 1;
                        $db['judges'][$jIdx]['lastSeenAt'] = $nowIso;
                        break;
                    }
                }
                persistDbOrFail($db);
                touchPhpJudgePresence($matchedId);
                session_regenerate_id(true);
                $_SESSION['auth'] = [
                    'role' => 'judge',
                    'userId' => $matchedId,
                    'displayName' => (string)$matched['name'],
                    'schoolId' => null,
                    'judgeId' => $matchedId,
                ];
                jsonResponse(200, [
                    'ok' => true,
                    'message' => 'เข้าสู่ระบบกรรมการตัดสิน: ' . $matched['name'],
                    'state' => buildClientPayload($db, $_SESSION['auth']),
                ]);
            }
            jsonResponse(401, ['ok' => false, 'error' => 'Username หรือ Password ของกรรมการไม่ถูกต้อง']);
        }

        if ($tab === 'manager') {
            $matched = null;
            foreach (($db['managers'] ?? []) as $mgr) {
                if (trim((string)($mgr['username'] ?? '')) === $username) {
                    $hash = (string)($mgr['passwordHash'] ?? '');
                    if ($hash !== '' && password_verify($password, $hash)) {
                        $matched = $mgr;
                        break;
                    }
                }
            }
            if ($matched) {
                session_regenerate_id(true);
                $_SESSION['auth'] = [
                    'role' => 'manager',
                    'userId' => (string)$matched['id'],
                    'displayName' => (string)$matched['name'],
                    'schoolId' => null,
                    'judgeId' => null,
                ];
                jsonResponse(200, [
                    'ok' => true,
                    'message' => 'เข้าสู่ระบบผู้จัดการแข่งขัน: ' . $matched['name'],
                    'state' => buildClientPayload($db, $_SESSION['auth']),
                ]);
            }
            jsonResponse(401, ['ok' => false, 'error' => 'ชื่อผู้ใช้หรือรหัสผ่านผู้จัดการแข่งขันไม่ถูกต้อง']);
        }

        if ($tab === 'registrar') {
            $matched = null;
            foreach (($db['registrars'] ?? []) as $regUser) {
                if (trim((string)($regUser['username'] ?? '')) === $username) {
                    $hash = (string)($regUser['passwordHash'] ?? '');
                    if ($hash !== '' && password_verify($password, $hash)) {
                        $matched = $regUser;
                        break;
                    }
                }
            }
            if ($matched) {
                session_regenerate_id(true);
                $_SESSION['auth'] = [
                    'role' => 'registrar',
                    'userId' => (string)$matched['id'],
                    'displayName' => (string)$matched['name'],
                    'schoolId' => null,
                    'judgeId' => null,
                ];
                jsonResponse(200, [
                    'ok' => true,
                    'message' => 'เข้าสู่ระบบเจ้าหน้าที่ลงทะเบียน: ' . $matched['name'],
                    'state' => buildClientPayload($db, $_SESSION['auth']),
                ]);
            }
            jsonResponse(401, ['ok' => false, 'error' => 'ชื่อผู้ใช้หรือรหัสผ่านเจ้าหน้าที่ลงทะเบียนไม่ถูกต้อง']);
        }
        jsonResponse(400, ['ok' => false, 'error' => 'ประเภทการเข้าสู่ระบบไม่ถูกต้อง']);
    }

    case 'lookup_judge_qr': {
        $token = extractPhpJudgeQrTokenInput($body['token'] ?? '');
        if ($token === null) {
            jsonResponse(400, ['ok' => false, 'error' => 'รูปแบบ QR Code บัตรกรรมการไม่ถูกต้อง']);
        }
        $found = findPhpJudgeByQrToken($db, $token);
        if (!$found) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลบัตรกรรมการหรือ QR Code นี้ถูกยกเลิกแล้ว']);
        }
        jsonResponse(200, [
            'ok' => true,
            'judge' => [
                'id' => (string)($found['id'] ?? ''),
                'name' => (string)($found['name'] ?? ''),
                'position' => (string)($found['position'] ?? 'กรรมการตัดสิน'),
                'competitionId' => (string)($found['competitionId'] ?? 'comp-1'),
                'level' => (string)($found['level'] ?? ''),
                'photoUrl' => (string)($found['photoUrl'] ?? ''),
            ],
        ]);
    }

    case 'login_judge_qr': {
        $token = extractPhpJudgeQrTokenInput($body['token'] ?? '');
        $pin = normalizePhpPinDigits($body['pin'] ?? '');
        if ($token === null) {
            jsonResponse(400, ['ok' => false, 'error' => 'รูปแบบ QR Code บัตรกรรมการไม่ถูกต้อง']);
        }
        if (!preg_match('/^\d{4,6}$/', $pin)) {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกรหัส PIN ตัวเลข 4–6 หลัก']);
        }
        $found = findPhpJudgeByQrToken($db, $token);
        if (!$found) {
            jsonResponse(401, ['ok' => false, 'error' => 'QR Code ไม่ถูกต้องหรือถูกยกเลิกแล้ว']);
        }
        $jId = (string)($found['id'] ?? '');
        $remSec = checkPhpJudgePinLockRemainingSec($jId);
        if ($remSec > 0) {
            $waitMin = max(1, (int)ceil($remSec / 60));
            jsonResponse(429, [
                'ok' => false,
                'error' => 'ใส่รหัส PIN ผิดเกิน 5 ครั้ง ระบบล็อกชั่วคราว กรุณารออีกประมาณ ' . $waitMin . ' นาที แล้วลองใหม่อีกครั้ง',
            ]);
        }
        $pinHash = (string)($found['pinHash'] ?? '');
        if ($pinHash === '' || !password_verify($pin, $pinHash)) {
            $fail = recordPhpJudgePinFailure($jId);
            if ($fail['lockedUntil'] > time()) {
                jsonResponse(429, [
                    'ok' => false,
                    'error' => 'ใส่รหัส PIN ผิดครบ 5 ครั้ง ระบบล็อกชั่วคราว 5 นาที กรุณารอสักครู่แล้วลองใหม่',
                ]);
            }
            $left = max(0, 5 - (int)$fail['count']);
            jsonResponse(401, ['ok' => false, 'error' => 'รหัส PIN ไม่ถูกต้อง (เหลือโอกาสอีก ' . $left . ' ครั้ง)']);
        }

        clearPhpJudgePinFailures($jId);
        $nowIso = gmdate('c');
        foreach ($db['judges'] as $jIdx => $jRow) {
            if ((string)($jRow['id'] ?? '') === $jId) {
                $db['judges'][$jIdx]['lastLoginAt'] = $nowIso;
                $db['judges'][$jIdx]['lastLoginMethod'] = 'qr';
                $db['judges'][$jIdx]['loginCount'] = ((int)($jRow['loginCount'] ?? 0)) + 1;
                $db['judges'][$jIdx]['lastSeenAt'] = $nowIso;
                break;
            }
        }
        persistDbOrFail($db);
        touchPhpJudgePresence($jId);
        session_regenerate_id(true);
        $_SESSION['auth'] = [
            'role' => 'judge',
            'userId' => $jId,
            'displayName' => (string)($found['name'] ?? ''),
            'schoolId' => null,
            'judgeId' => $jId,
        ];
        jsonResponse(200, [
            'ok' => true,
            'message' => 'เข้าสู่ระบบกรรมการตัดสิน: ' . ($found['name'] ?? ''),
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'school_signup': {
        $code = trim((string)($body['schoolCode'] ?? ''));
        $name = mb_substr(trim((string)($body['name'] ?? '')), 0, 200);
        $director = mb_substr(trim((string)($body['director'] ?? '')), 0, 200);
        $phone = mb_substr(trim((string)($body['phone'] ?? '')), 0, 60);
        $subdistrict = mb_substr(trim((string)($body['subdistrict'] ?? '')), 0, 120);
        $district = mb_substr(trim((string)($body['district'] ?? '')), 0, 120);
        $province = mb_substr(trim((string)($body['province'] ?? '')), 0, 120);
        $postalCode = mb_substr(trim((string)($body['postalCode'] ?? '')), 0, 10);
        $password = trim((string)($body['password'] ?? ''));

        if ($code === '' || $name === '' || $director === '' || $password === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกข้อมูลโรงเรียนให้ครบถ้วน']);
        }
        if ($subdistrict === '' || $district === '' || $province === '' || $postalCode === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกข้อมูลที่อยู่โรงเรียน (ตำบล อำเภอ จังหวัด รหัสไปรษณีย์) ให้ครบถ้วน']);
        }
        if (!preg_match('/^\d{5}$/', $postalCode)) {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกรหัสไปรษณีย์เป็นตัวเลข 5 หลัก']);
        }
        if (safeStrLen($password) < 4) {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากำหนดรหัสผ่านอย่างน้อย 4 ตัวอักษร']);
        }
        foreach ($db['schools'] as $sch) {
            if (trim((string)($sch['schoolCode'] ?? '')) === $code) {
                jsonResponse(409, ['ok' => false, 'error' => 'รหัสสถานศึกษานี้มีในระบบแล้ว (จำกัดโรงเรียนละ ๑ User)']);
            }
        }

        $safeCodeSlug = preg_replace('/[^a-zA-Z0-9_\-]/', '', $code) ?: bin2hex(random_bytes(3));
        $newSchool = [
            'id' => 'sch-' . $safeCodeSlug . '-' . time(),
            'schoolCode' => $code,
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'name' => $name,
            'director' => $director,
            'phone' => $phone !== '' ? $phone : '-',
            'subdistrict' => $subdistrict,
            'district' => $district,
            'province' => $province,
            'postalCode' => $postalCode,
        ];
        $db['schools'][] = $newSchool;
        persistDbOrFail($db);

        session_regenerate_id(true);
        $_SESSION['auth'] = [
            'role' => 'school',
            'userId' => $newSchool['id'],
            'displayName' => $newSchool['name'],
            'schoolId' => $newSchool['id'],
            'judgeId' => null,
        ];

        jsonResponse(200, [
            'ok' => true,
            'message' => 'สมัครสมาชิกโรงเรียน ' . $name . ' และเข้าสู่ระบบเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'logout': {
        $prevAuth = $_SESSION['auth'] ?? [];
        $prevRole = (string)($prevAuth['role'] ?? 'guest');
        $prevJudge = null;
        if ($prevRole === 'judge' && !empty($prevAuth['judgeId'])) {
            $prevJudgeId = (string)$prevAuth['judgeId'];
            foreach ($db['judges'] as $jIdx => $jdg) {
                if ((string)($jdg['id'] ?? '') === $prevJudgeId) {
                    $prevJudge = $jdg;
                    if (!empty($db['judges'][$jIdx]['lastSeenAt'])) {
                        $db['judges'][$jIdx]['lastSeenAt'] = '';
                        persistDbKeepPublicCache($db);
                    }
                    break;
                }
            }
            clearPhpJudgePresence($prevJudgeId);
        }
        $prevActor = resolvePhpDharmaActor($prevAuth, $prevJudge);
        releasePhpDharmaClaimsByActor($prevActor['actorId']);
        session_regenerate_id(true);
        $_SESSION['auth'] = [
            'role' => 'guest',
            'userId' => null,
            'displayName' => 'ผู้เยี่ยมชมทั่วไป',
            'schoolId' => null,
            'judgeId' => null,
        ];
        jsonResponse(200, [
            'ok' => true,
            'message' => 'ออกจากระบบเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_registration': {
        requireRoles(['admin', 'manager', 'registrar', 'school']);
        $role = currentRole();
        $editingIdPreview = isset($body['id']) && is_string($body['id']) && trim($body['id']) !== '' ? trim($body['id']) : null;
        if ($role === 'registrar' && $editingIdPreview === null) {
            jsonResponse(403, ['ok' => false, 'error' => 'เจ้าหน้าที่ลงทะเบียนไม่สามารถเพิ่มทีมใหม่ได้ (สามารถแก้ไขข้อมูลทีมเดิมได้เท่านั้น)']);
        }
        if ($role === 'school' && empty($db['registrationOpen']) && $editingIdPreview === null) {
            jsonResponse(403, ['ok' => false, 'error' => 'ขณะนี้ระบบปิดรับสมัครแข่งขันแล้ว']);
        }

        $editingId = isset($body['id']) && is_string($body['id']) && trim($body['id']) !== ''
            ? trim($body['id'])
            : null;
        $schoolId = $role === 'school'
            ? (string)($_SESSION['auth']['schoolId'] ?? '')
            : trim((string)($body['schoolId'] ?? ''));
        $compId = trim((string)($body['competitionId'] ?? ''));
        $level = trim((string)($body['level'] ?? ''));

        $comp = findCompetition($compId);
        if (!$comp || !in_array($level, $comp['levels'], true)) {
            jsonResponse(400, ['ok' => false, 'error' => 'รายการแข่งขันหรือระดับชั้นไม่ถูกต้อง']);
        }

        $schoolExists = false;
        foreach ($db['schools'] as $sch) {
            if (($sch['id'] ?? '') === $schoolId) {
                $schoolExists = true;
                break;
            }
        }
        if (!$schoolExists) {
            jsonResponse(400, ['ok' => false, 'error' => 'ไม่พบข้อมูลโรงเรียนที่เลือก']);
        }

        $rawStudents = is_array($body['students'] ?? null) ? $body['students'] : [];
        $students = [];
        foreach ($rawStudents as $st) {
            if (!is_array($st)) {
                continue;
            }
            $stName = trim((string)($st['name'] ?? ''));
            if ($stName === '') {
                continue;
            }
            $photo = saveValidatedImageDataUrl((string)($st['photoUrl'] ?? ''), 'stu', 'students');
            $students[] = ['name' => $stName, 'photoUrl' => $photo];
        }
        if (count($students) === 0 || count($students) > (int)$comp['teamSize']) {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกรายชื่อผู้เข้าแข่งขันให้ถูกต้องตามจำนวนสมาชิก (' . $comp['type'] . ')']);
        }

        $rawCoaches = is_array($body['coaches'] ?? null) ? $body['coaches'] : [];
        $coaches = [];
        foreach ($rawCoaches as $c) {
            $cName = is_string($c) ? trim($c) : trim((string)($c['name'] ?? ''));
            if ($cName === '') {
                continue;
            }
            $cPhoto = is_array($c) ? saveValidatedImageDataUrl((string)($c['photoUrl'] ?? ''), 'coach', 'coaches') : '';
            $coaches[] = ['name' => $cName, 'photoUrl' => $cPhoto];
        }
        if (count($coaches) === 0 || count($coaches) > 3) {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกรายชื่อครูผู้ฝึกสอน 1-3 ท่าน']);
        }

        $qSong = trim((string)($body['qualifyingSong'] ?? ''));
        $fSong = trim((string)($body['finalSong'] ?? ''));
        if (!empty($comp['requiresSongs']) && ($qSong === '' || $fSong === '')) {
            jsonResponse(400, ['ok' => false, 'error' => 'รายการเพลงไทยลูกทุ่งต้องระบุชื่อเพลงรอบคัดเลือกและรอบตัดสิน']);
        }

        // Duplicate check per school + competition + level (enforced for school/registrar; admin & manager can add extra teams)
        if (!in_array($role, ['admin', 'manager'], true)) {
            foreach ($db['registrations'] as $existing) {
                if (
                    ($existing['id'] ?? '') !== $editingId
                    && ($existing['schoolId'] ?? '') === $schoolId
                    && ($existing['competitionId'] ?? '') === $compId
                    && ($existing['level'] ?? '') === $level
                ) {
                    jsonResponse(409, ['ok' => false, 'error' => 'โรงเรียนนี้สมัครกิจกรรม "' . $comp['name'] . '" ระดับ "' . $level . '" ไปแล้ว (จำกัด 1 ทีมต่อกิจกรรมต่อระดับชั้น)']);
                }
            }
        }

        $removedUploads = [];
        $prevStudentPhotoByName = [];
        $prevCoachPhotoByName = [];
        if ($editingId !== null) {
            $updated = false;
            foreach ($db['registrations'] as $idx => $existing) {
                if (($existing['id'] ?? '') === $editingId) {
                    if ($role === 'school' && ($existing['schoolId'] ?? '') !== $schoolId) {
                        jsonResponse(403, ['ok' => false, 'error' => 'ไม่สามารถแก้ไขรายการของโรงเรียนอื่นได้']);
                    }
                    if ($role === 'registrar') {
                        $maxAllowedStudents = max(1, is_array($existing['students'] ?? null) ? count($existing['students']) : 0);
                        $maxAllowedCoaches = max(1, is_array($existing['coaches'] ?? null) ? count($existing['coaches']) : 0);
                        if (count($students) > $maxAllowedStudents) {
                            jsonResponse(403, ['ok' => false, 'error' => 'เจ้าหน้าที่ลงทะเบียนไม่สามารถเพิ่มจำนวนผู้เข้าแข่งขันได้ (แก้ไขข้อมูลรายชื่อเดิมได้เท่านั้น)']);
                        }
                        if (count($coaches) > $maxAllowedCoaches) {
                            jsonResponse(403, ['ok' => false, 'error' => 'เจ้าหน้าที่ลงทะเบียนไม่สามารถเพิ่มจำนวนครูผู้ฝึกสอนได้ (แก้ไขข้อมูลรายชื่อเดิมได้เท่านั้น)']);
                        }
                    }
                    foreach (($existing['students'] ?? []) as $ps) {
                        if (is_array($ps) && !empty($ps['name']) && !empty($ps['photoUrl'])) {
                            $prevStudentPhotoByName[trim((string)$ps['name'])] = (string)$ps['photoUrl'];
                        }
                    }
                    foreach (($existing['coaches'] ?? []) as $pc) {
                        if (is_array($pc) && !empty($pc['name']) && !empty($pc['photoUrl'])) {
                            $prevCoachPhotoByName[trim((string)$pc['name'])] = (string)$pc['photoUrl'];
                        }
                    }
                    $removedUploads = collectRegUploadPaths($existing);
                    $db['registrations'][$idx] = [
                        'id' => $editingId,
                        'schoolId' => $schoolId,
                        'competitionId' => $compId,
                        'level' => $level,
                        'students' => $students,
                        'coaches' => $coaches,
                        'qualifyingSong' => $comp['requiresSongs'] ? $qSong : '',
                        'finalSong' => $comp['requiresSongs'] ? $fSong : '',
                    ];
                    $updated = true;
                    break;
                }
            }
            if (!$updated) {
                jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบรายการสมัครที่ต้องการแก้ไข']);
            }
            $msg = 'บันทึกการแก้ไขข้อมูลการสมัครเรียบร้อยแล้ว';
        } else {
            $db['registrations'][] = [
                'id' => 'reg-' . bin2hex(random_bytes(5)),
                'schoolId' => $schoolId,
                'competitionId' => $compId,
                'level' => $level,
                'students' => $students,
                'coaches' => $coaches,
                'qualifyingSong' => $comp['requiresSongs'] ? $qSong : '',
                'finalSong' => $comp['requiresSongs'] ? $fSong : '',
            ];
            $msg = 'ลงทะเบียนเข้าร่วมการแข่งขันเรียบร้อยแล้ว';
        }

        // Sync latest photo across same-school registrations with identical student/coach name and mark superseded photos for deletion
        $latestStudentPhotosByName = [];
        foreach ($students as $st) {
            $sName = trim((string)($st['name'] ?? ''));
            $sPhoto = (string)($st['photoUrl'] ?? '');
            if ($sName !== '' && $sPhoto !== '' && ($editingId === null || ($prevStudentPhotoByName[$sName] ?? '') !== $sPhoto)) {
                $latestStudentPhotosByName[$sName] = $sPhoto;
            }
        }
        $latestCoachPhotosByName = [];
        foreach ($coaches as $co) {
            $cName = trim((string)($co['name'] ?? ''));
            $cPhoto = (string)($co['photoUrl'] ?? '');
            if ($cName !== '' && $cPhoto !== '' && ($editingId === null || ($prevCoachPhotoByName[$cName] ?? '') !== $cPhoto)) {
                $latestCoachPhotosByName[$cName] = $cPhoto;
            }
        }
        if (count($latestStudentPhotosByName) > 0 || count($latestCoachPhotosByName) > 0) {
            foreach ($db['registrations'] as &$regRef) {
                if (($regRef['schoolId'] ?? '') !== $schoolId) {
                    continue;
                }
                if (count($latestStudentPhotosByName) > 0 && is_array($regRef['students'] ?? null)) {
                    foreach ($regRef['students'] as &$stRef) {
                        $sName = trim((string)($stRef['name'] ?? ''));
                        if (isset($latestStudentPhotosByName[$sName])) {
                            $nextUrl = $latestStudentPhotosByName[$sName];
                            $oldUrl = (string)($stRef['photoUrl'] ?? '');
                            if ($oldUrl !== '' && $oldUrl !== $nextUrl) {
                                $removedUploads[] = $oldUrl;
                            }
                            $stRef['photoUrl'] = $nextUrl;
                        }
                    }
                    unset($stRef);
                }
                if (count($latestCoachPhotosByName) > 0 && is_array($regRef['coaches'] ?? null)) {
                    foreach ($regRef['coaches'] as &$coRef) {
                        if (!is_array($coRef)) {
                            continue;
                        }
                        $cName = trim((string)($coRef['name'] ?? ''));
                        if (isset($latestCoachPhotosByName[$cName])) {
                            $nextUrl = $latestCoachPhotosByName[$cName];
                            $oldUrl = (string)($coRef['photoUrl'] ?? '');
                            if ($oldUrl !== '' && $oldUrl !== $nextUrl) {
                                $removedUploads[] = $oldUrl;
                            }
                            $coRef['photoUrl'] = $nextUrl;
                        }
                    }
                    unset($coRef);
                }
            }
            unset($regRef);
        }

        persistDbOrFail($db);
        foreach ($removedUploads as $oldPath) {
            deleteLocalUploadIfUnused($oldPath, $db);
        }
        prunePhpOrphanPersonUploads($db, 1800);
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'delete_registration': {
        requireRoles(['admin', 'manager', 'registrar', 'school']);
        $role = currentRole();
        if ($role === 'school' && empty($db['registrationOpen'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ขณะนี้ระบบปิดรับสมัครแข่งขันแล้ว']);
        }
        $regId = trim((string)($body['id'] ?? ''));
        $foundIndex = null;
        $removedUploads = [];
        foreach ($db['registrations'] as $idx => $r) {
            if (($r['id'] ?? '') === $regId) {
                if ($role === 'school' && ($r['schoolId'] ?? '') !== ($_SESSION['auth']['schoolId'] ?? '')) {
                    jsonResponse(403, ['ok' => false, 'error' => 'ไม่สามารถลบรายการของโรงเรียนอื่นได้']);
                }
                $foundIndex = $idx;
                $removedUploads = collectRegUploadPaths($r);
                break;
            }
        }
        if ($foundIndex === null) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบรายการสมัครที่ต้องการลบ']);
        }
        array_splice($db['registrations'], $foundIndex, 1);
        unset(
            $db['scores'][$regId],
            $db['scoreCriteriaDetails'][$regId],
            $db['roundScores'][$regId],
            $db['roundScoreCriteriaDetails'][$regId],
            $db['checkIns'][$regId],
            $db['trophyCheckIns'][$regId],
            $db['absentRegs'][$regId],
            $db['recusedJudges'][$regId],
            $db['tieBreakNotes'][$regId],
            $db['dharmaQuizSheets'][$regId]
        );
        removeRegFromPhpCompetitionOrders($db, $regId);
        deletePhpDharmaClaimsByRegIds([$regId]);
        persistDbOrFail($db);
        foreach ($removedUploads as $oldPath) {
            deleteLocalUploadIfUnused($oldPath, $db);
        }
        jsonResponse(200, [
            'ok' => true,
            'message' => 'ยกเลิกการสมัครแข่งขันเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_competition_checkin': {
        requireRoles(['admin', 'manager', 'registrar']);
        $status = trim((string)($body['status'] ?? ''));
        if (!in_array($status, ['checked_in', 'pending', 'absent'], true)) {
            jsonResponse(400, ['ok' => false, 'error' => 'สถานะไม่ถูกต้อง']);
        }

        $regId = trim((string)($body['registrationId'] ?? ''));
        $rawRegIds = is_array($body['registrationIds'] ?? null)
            ? array_values(array_filter(array_map(static function ($x) { return trim((string)$x); }, $body['registrationIds'])))
            : [];
        $batchSchoolId = trim((string)($body['schoolId'] ?? ''));
        $batchCompId = trim((string)($body['competitionId'] ?? ''));
        $batchLevel = trim((string)($body['level'] ?? ''));
        $pendingOnly = !empty($body['pendingOnly']);

        $targetRegs = [];
        if ($regId !== '') {
            foreach ($db['registrations'] as $r) {
                if (($r['id'] ?? '') === $regId) {
                    $targetRegs[] = $r;
                    break;
                }
            }
        } elseif (count($rawRegIds) > 0) {
            $idLookup = array_flip($rawRegIds);
            foreach ($db['registrations'] as $r) {
                if (isset($idLookup[(string)($r['id'] ?? '')])) {
                    $targetRegs[] = $r;
                }
            }
        } elseif ($batchSchoolId !== '' && $batchCompId !== '') {
            foreach ($db['registrations'] as $r) {
                if (
                    ($r['schoolId'] ?? '') === $batchSchoolId
                    && ($r['competitionId'] ?? '') === $batchCompId
                    && ($batchLevel === '' || $batchLevel === 'ทั้งหมด' || trim((string)($r['level'] ?? '')) === $batchLevel)
                ) {
                    $targetRegs[] = $r;
                }
            }
        } elseif ($pendingOnly && $batchCompId !== '') {
            foreach ($db['registrations'] as $r) {
                $rId = (string)($r['id'] ?? '');
                if ($rId === '') continue;
                $rec = $db['checkIns'][$rId] ?? null;
                $isChk = is_array($rec) && (!empty($rec['checkedIn']) || ($rec['status'] ?? '') === 'checked_in');
                $isAbs = !empty($db['absentRegs'][$rId]);
                if (
                    ($r['competitionId'] ?? '') === $batchCompId
                    && ($batchLevel === '' || $batchLevel === 'ทั้งหมด' || trim((string)($r['level'] ?? '')) === $batchLevel)
                    && !$isChk
                    && !$isAbs
                ) {
                    $targetRegs[] = $r;
                }
            }
        }

        if (count($targetRegs) === 0) {
            jsonResponse(404, ['ok' => false, 'error' => $pendingOnly ? 'ไม่มีทีมที่รอลงทะเบียนในรายการนี้' : 'ไม่พบรายการผู้เข้าแข่งขัน']);
        }

        if ($status === 'absent') {
            foreach ($targetRegs as $reg) {
                $metaKey = ($reg['competitionId'] ?? '') . '__' . ($reg['level'] ?? '');
                if (!empty($db['evalMeta'][$metaKey]['approved'])) {
                    jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถปรับสถานะไม่เข้าร่วมได้']);
                }
            }
        }

        $nowIso = gmdate('c');
        $updatedBy = (string)($_SESSION['auth']['displayName'] ?? '');
        $clearedClaimIds = [];
        foreach ($targetRegs as $reg) {
            $id = (string)($reg['id'] ?? '');
            if ($id === '') continue;
            if ($status === 'absent') {
                $db['absentRegs'][$id] = true;
                unset(
                    $db['scores'][$id],
                    $db['scoreCriteriaDetails'][$id],
                    $db['roundScores'][$id],
                    $db['roundScoreCriteriaDetails'][$id],
                    $db['checkIns'][$id],
                    $db['trophyCheckIns'][$id],
                    $db['dharmaQuizSheets'][$id]
                );
                removeRegFromPhpCompetitionOrders($db, $id);
                $clearedClaimIds[] = $id;
            } elseif ($status === 'checked_in') {
                unset($db['absentRegs'][$id]);
                $db['checkIns'][$id] = [
                    'checkedIn' => true,
                    'checkedInAt' => $nowIso,
                    'updatedBy' => $updatedBy,
                ];
            } else {
                unset($db['absentRegs'][$id], $db['checkIns'][$id]);
                $clearedClaimIds[] = $id;
            }
        }
        if (count($clearedClaimIds) > 0) {
            deletePhpDharmaClaimsByRegIds($clearedClaimIds);
        }

        persistDbKeepPublicCache($db);
        $cnt = count($targetRegs);
        $isBatch = $cnt > 1 || $batchSchoolId !== '' || $pendingOnly;
        if ($status === 'checked_in') {
            $msg = $isBatch
                ? "ลงทะเบียนรายงานตัวเข้าร่วมแข่งขันแบบโรงเรียนเรียบร้อยแล้ว ({$cnt} ทีม)"
                : 'ลงทะเบียนรายงานตัวเข้าร่วมแข่งขันเรียบร้อยแล้ว';
        } elseif ($status === 'absent') {
            $msg = $pendingOnly
                ? "แจ้งไม่เข้าร่วมแข่งขันสำหรับทีมที่ยังไม่ลงทะเบียนเรียบร้อยแล้ว ({$cnt} ทีม)"
                : ($isBatch
                    ? "บันทึกสถานะไม่เข้าร่วมแข่งขันทั้งโรงเรียนเรียบร้อยแล้ว ({$cnt} ทีม)"
                    : 'บันทึกสถานะไม่เข้าร่วมแข่งขันเรียบร้อยแล้ว');
        } else {
            $msg = $isBatch
                ? "ยกเลิกการลงทะเบียนรายงานตัวทั้งโรงเรียนเรียบร้อยแล้ว ({$cnt} ทีม)"
                : 'ยกเลิกการลงทะเบียนรายงานตัวเรียบร้อยแล้ว';
        }
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'save_schedule': {
        requireRoles(['admin']);
        $key = trim((string)($body['key'] ?? ''));
        $venue = trim((string)($body['venue'] ?? ''));
        $dateLabel = trim((string)($body['dateLabel'] ?? EVENT_DATE_TH));
        $timeRange = trim((string)($body['timeRange'] ?? ''));
        $notes = trim((string)($body['notes'] ?? ''));
        if ($key === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'ไม่พบรายการตารางแข่งขัน']);
        }
        $db['schedules'][$key] = [
            'venue' => $venue !== '' ? $venue : 'กำหนดในวันงาน',
            'dateLabel' => $dateLabel !== '' ? $dateLabel : EVENT_DATE_TH,
            'timeRange' => $timeRange !== '' ? $timeRange : '08.30 น. เป็นต้นไป',
            'notes' => $notes,
        ];
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => 'บันทึกข้อมูลตารางการแข่งขันเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_criteria': {
        requireRoles(['admin', 'manager']);
        $compId = trim((string)($body['competitionId'] ?? ''));
        if (!findCompetition($compId)) {
            jsonResponse(400, ['ok' => false, 'error' => 'ไม่พบรายการแข่งขัน']);
        }
        $items = is_array($body['criteria'] ?? null) ? $body['criteria'] : [];
        $cleaned = [];
        foreach ($items as $idx => $item) {
            if (!is_array($item)) {
                continue;
            }
            $label = trim((string)($item['label'] ?? ''));
            $max = (float)($item['max'] ?? 0);
            if ($label === '' || $max <= 0) {
                continue;
            }
            $key = trim((string)($item['key'] ?? ''));
            if ($key === '') {
                $key = 'crit_' . ($idx + 1) . '_' . bin2hex(random_bytes(3));
            }
            $cleaned[] = [
                'key' => $key,
                'label' => $label,
                'max' => $max,
                'maxLabel' => $max . ' คะแนน',
            ];
        }
        $db['customCriteriaByComp'][$compId] = $cleaned;
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => 'บันทึกเกณฑ์การให้คะแนนเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'reset_criteria': {
        requireRoles(['admin', 'manager']);
        $compId = trim((string)($body['competitionId'] ?? ''));
        if (!findCompetition($compId)) {
            jsonResponse(400, ['ok' => false, 'error' => 'ไม่พบรายการแข่งขัน']);
        }
        $db['customCriteriaByComp'][$compId] = getDefaultCompetitionCriteria($compId);
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => 'คืนค่าเกณฑ์การให้คะแนนมาตรฐานเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_cert_config': {
        requireRoles(['admin', 'manager']);
        $current = mergeCertNumberConfig($db['certNumberConfig'] ?? null);
        $currentOverrides = is_object($current['overrides']) ? [] : (array)$current['overrides'];
        $nextOverrides = isset($body['overrides']) && is_array($body['overrides']) ? $body['overrides'] : $currentOverrides;
        $mergedInput = [
            'prefix' => $body['prefix'] ?? $current['prefix'],
            'year' => $body['year'] ?? $current['year'],
            'digits' => $body['digits'] ?? $current['digits'],
            'codes' => array_merge((array)$current['codes'], is_array($body['codes'] ?? null) ? $body['codes'] : []),
            'startSeq' => array_merge((array)$current['startSeq'], is_array($body['startSeq'] ?? null) ? $body['startSeq'] : []),
            'overrides' => $nextOverrides,
        ];
        $db['certNumberConfig'] = mergeCertNumberConfig($mergedInput);
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => 'บันทึกการตั้งค่าทะเบียนเลขที่เกียรติบัตรเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_cert_override': {
        requireRoles(['admin', 'manager']);
        $key = trim((string)($body['key'] ?? ''));
        if ($key === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'ไม่พบรหัสรายการเกียรติบัตร']);
        }
        $key = function_exists('mb_substr') ? mb_substr($key, 0, 120, 'UTF-8') : substr($key, 0, 120);
        $val = trim((string)preg_replace('/\s+/u', ' ', (string)($body['certNumber'] ?? '')));
        $val = function_exists('mb_substr') ? mb_substr($val, 0, 100, 'UTF-8') : substr($val, 0, 100);
        $current = mergeCertNumberConfig($db['certNumberConfig'] ?? null);
        $overrides = is_object($current['overrides']) ? [] : (array)$current['overrides'];
        if ($val !== '') {
            $overrides[$key] = $val;
        } else {
            unset($overrides[$key]);
        }
        $current['overrides'] = $overrides;
        $db['certNumberConfig'] = mergeCertNumberConfig($current);
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => $val !== '' ? 'บันทึกเลขที่เกียรติบัตรที่กำหนดเองเรียบร้อยแล้ว' : 'คืนค่าเลขที่เกียรติบัตรอัตโนมัติเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'reset_cert_config': {
        requireRoles(['admin', 'manager']);
        $clearOverrides = !empty($body['clearOverrides']);
        $def = getDefaultCertNumberConfig();
        if (!$clearOverrides) {
            $current = mergeCertNumberConfig($db['certNumberConfig'] ?? null);
            $def['overrides'] = $current['overrides'];
        }
        $db['certNumberConfig'] = mergeCertNumberConfig($def);
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => 'คืนค่ารูปแบบเลขที่เกียรติบัตรมาตรฐานเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_event_config': {
        requireRoles(['admin']);
        $current = mergeEventConfig($db['eventConfig'] ?? null);
        $mergedInput = array_merge($current, is_array($body) ? $body : []);
        $merged = mergeEventConfig($mergedInput);
        $db['eventConfig'] = $merged;
        $syncCertYear = !empty($body['syncCertYear']);
        if ($syncCertYear) {
            $curCert = mergeCertNumberConfig($db['certNumberConfig'] ?? null);
            $curCert['year'] = $merged['year'];
            $db['certNumberConfig'] = mergeCertNumberConfig($curCert);
        }
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => $syncCertYear
                ? ('บันทึกการตั้งค่าประจำปี ' . $merged['year'] . ' และซิงค์ปีเลขที่เกียรติบัตรเรียบร้อยแล้ว')
                : ('บันทึกการตั้งค่าประจำปี ' . $merged['year'] . ' เรียบร้อยแล้ว'),
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'reset_year': {
        requireRoles(['admin']);
        $confirmText = trim((string)($body['confirmText'] ?? ''));
        if ($confirmText !== 'เริ่มปีใหม่') {
            jsonResponse(400, [
                'ok' => false,
                'error' => 'กรุณาพิมพ์คำยืนยัน "เริ่มปีใหม่" ให้ถูกต้องก่อนดำเนินการ',
            ]);
        }

        $clearRegistrations = !array_key_exists('clearRegistrations', $body) || !empty($body['clearRegistrations']);
        $clearDharmaConfigs = !empty($body['clearDharmaConfigs']);
        $clearCertOverrides = !array_key_exists('clearCertOverrides', $body) || !empty($body['clearCertOverrides']);
        $clearJudges = !empty($body['clearJudges']);
        $clearAnnouncements = !empty($body['clearAnnouncements']);
        $clearSupportThreads = !empty($body['clearSupportThreads']);
        $clearVisitorStats = !empty($body['clearVisitorStats']);
        $closeRegistration = !array_key_exists('closeRegistration', $body) || !empty($body['closeRegistration']);

        $cleared = [
            'registrations' => 0,
            'judges' => 0,
            'announcements' => 0,
            'supportThreads' => 0,
            'certOverrides' => 0,
        ];

        if ($clearRegistrations) {
            $regIds = [];
            foreach ((array)($db['registrations'] ?? []) as $regRow) {
                if (is_array($regRow) && !empty($regRow['id'])) {
                    $regIds[] = (string)$regRow['id'];
                }
            }
            $cleared['registrations'] = count((array)($db['registrations'] ?? []));
            $db['registrations'] = [];
            $db['scores'] = [];
            $db['scoreCriteriaDetails'] = [];
            $db['roundScores'] = [];
            $db['roundScoreCriteriaDetails'] = [];
            $db['checkIns'] = [];
            $db['trophyCheckIns'] = [];
            $db['evalMeta'] = [];
            $db['absentRegs'] = [];
            $db['recusedJudges'] = [];
            $db['tieBreakNotes'] = [];
            $db['dharmaQuizSheets'] = [];
            $db['competitionOrders'] = [];
            if (count($regIds) > 0 && function_exists('deletePhpDharmaClaimsByRegIds')) {
                deletePhpDharmaClaimsByRegIds($regIds);
            }
        }
        if ($clearDharmaConfigs) {
            $db['dharmaQuizConfigs'] = [];
        }
        if ($clearCertOverrides) {
            $curCert = mergeCertNumberConfig($db['certNumberConfig'] ?? null);
            $curOverrides = is_object($curCert['overrides']) ? [] : (array)$curCert['overrides'];
            $cleared['certOverrides'] = count($curOverrides);
            $curCert['overrides'] = new stdClass();
            $db['certNumberConfig'] = mergeCertNumberConfig($curCert);
        }
        if ($clearJudges) {
            $prevJudges = (array)($db['judges'] ?? []);
            $cleared['judges'] = count($prevJudges);
            foreach ($prevJudges as $pj) {
                if (is_array($pj) && !empty($pj['id'])) {
                    $jid = (string)$pj['id'];
                    if (function_exists('clearPhpJudgePinFailures')) {
                        clearPhpJudgePinFailures($jid);
                    }
                    if (function_exists('clearPhpJudgePresence')) {
                        clearPhpJudgePresence($jid);
                    }
                }
            }
            $db['judges'] = [];
        }
        if ($clearAnnouncements) {
            $curBoard = mergeAnnouncementBoard($db['announcementBoard'] ?? null);
            $cleared['announcements'] = count($curBoard['items'] ?? []);
            $curBoard['items'] = [];
            $db['announcementBoard'] = $curBoard;
        }
        if ($clearSupportThreads) {
            $cleared['supportThreads'] = count((array)($db['supportThreads'] ?? []));
            $db['supportThreads'] = [];
        }
        if ($clearVisitorStats) {
            $db['visitorStats'] = getDefaultVisitorStats();
        }
        if ($closeRegistration) {
            $db['registrationOpen'] = false;
        }

        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => 'รีเซ็ตข้อมูลสำหรับเริ่มปีใหม่เรียบร้อยแล้ว (ล้างทีมสมัคร ' . $cleared['registrations'] . ' ทีม' . ($clearJudges ? ', กรรมการ ' . $cleared['judges'] . ' ท่าน' : '') . ')',
            'cleared' => $cleared,
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_admin_school': {
        requireRoles(['admin']);
        $id = isset($body['id']) && is_string($body['id']) && trim($body['id']) !== '' ? trim($body['id']) : null;
        $code = trim((string)($body['schoolCode'] ?? ''));
        $name = mb_substr(trim((string)($body['name'] ?? '')), 0, 200);
        $director = mb_substr(trim((string)($body['director'] ?? '')), 0, 200);
        $phone = mb_substr(trim((string)($body['phone'] ?? '')), 0, 60);
        $subdistrict = mb_substr(trim((string)($body['subdistrict'] ?? '')), 0, 120);
        $district = mb_substr(trim((string)($body['district'] ?? '')), 0, 120);
        $province = mb_substr(trim((string)($body['province'] ?? '')), 0, 120);
        $postalCode = mb_substr(trim((string)($body['postalCode'] ?? '')), 0, 10);
        $password = trim((string)($body['password'] ?? ''));

        if ($code === '' || $name === '' || $director === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกข้อมูลโรงเรียนให้ครบถ้วน']);
        }
        if ($postalCode !== '' && !preg_match('/^\d{5}$/', $postalCode)) {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกรหัสไปรษณีย์เป็นตัวเลข 5 หลัก']);
        }
        foreach ($db['schools'] as $sch) {
            if (($sch['id'] ?? '') !== $id && trim((string)($sch['schoolCode'] ?? '')) === $code) {
                jsonResponse(409, ['ok' => false, 'error' => 'รหัสสถานศึกษานี้มีในระบบแล้ว']);
            }
        }
        if ($id !== null) {
            $updated = false;
            foreach ($db['schools'] as $idx => $sch) {
                if (($sch['id'] ?? '') === $id) {
                    $db['schools'][$idx]['schoolCode'] = $code;
                    $db['schools'][$idx]['name'] = $name;
                    $db['schools'][$idx]['director'] = $director;
                    $db['schools'][$idx]['phone'] = $phone;
                    $db['schools'][$idx]['subdistrict'] = $subdistrict;
                    $db['schools'][$idx]['district'] = $district;
                    $db['schools'][$idx]['province'] = $province;
                    $db['schools'][$idx]['postalCode'] = $postalCode;
                    if ($password !== '') {
                        $db['schools'][$idx]['passwordHash'] = password_hash($password, PASSWORD_DEFAULT);
                        unset($db['schools'][$idx]['password']);
                    }
                    $updated = true;
                    break;
                }
            }
            if (!$updated) {
                jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลโรงเรียน']);
            }
            $msg = 'อัปเดตข้อมูลโรงเรียนเรียบร้อยแล้ว';
        } else {
            if ($password === '') {
                $password = '1234';
            }
            $safeCodeSlug = preg_replace('/[^a-zA-Z0-9_\-]/', '', $code) ?: bin2hex(random_bytes(3));
            $db['schools'][] = [
                'id' => 'sch-' . $safeCodeSlug . '-' . time(),
                'schoolCode' => $code,
                'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
                'name' => $name,
                'director' => $director,
                'phone' => $phone,
                'subdistrict' => $subdistrict,
                'district' => $district,
                'province' => $province,
                'postalCode' => $postalCode,
            ];
            $msg = 'เพิ่มข้อมูลโรงเรียนเรียบร้อยแล้ว';
        }
        persistDbOrFail($db);
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'save_school_profile': {
        requireRoles(['school']);
        $schoolId = (string)($_SESSION['auth']['schoolId'] ?? '');
        $name = mb_substr(trim((string)($body['name'] ?? '')), 0, 200);
        $director = mb_substr(trim((string)($body['director'] ?? '')), 0, 200);
        $phone = mb_substr(trim((string)($body['phone'] ?? '')), 0, 60);
        $subdistrict = mb_substr(trim((string)($body['subdistrict'] ?? '')), 0, 120);
        $district = mb_substr(trim((string)($body['district'] ?? '')), 0, 120);
        $province = mb_substr(trim((string)($body['province'] ?? '')), 0, 120);
        $postalCode = mb_substr(trim((string)($body['postalCode'] ?? '')), 0, 10);
        $password = trim((string)($body['password'] ?? ''));

        if ($schoolId === '') {
            jsonResponse(403, ['ok' => false, 'error' => 'ไม่พบบัญชีโรงเรียนที่เข้าสู่ระบบ']);
        }
        if ($name === '' || $director === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกชื่อโรงเรียนและชื่อผู้อำนวยการให้ครบถ้วน']);
        }
        if ($subdistrict === '' || $district === '' || $province === '' || $postalCode === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกข้อมูลที่อยู่โรงเรียน (ตำบล อำเภอ จังหวัด รหัสไปรษณีย์) ให้ครบถ้วน']);
        }
        if (!preg_match('/^\d{5}$/', $postalCode)) {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกรหัสไปรษณีย์เป็นตัวเลข 5 หลัก']);
        }
        if ($password !== '' && mb_strlen($password) < 4) {
            jsonResponse(400, ['ok' => false, 'error' => 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร']);
        }

        $updated = false;
        foreach ($db['schools'] as $idx => $sch) {
            if (($sch['id'] ?? '') === $schoolId) {
                $db['schools'][$idx]['name'] = $name;
                $db['schools'][$idx]['director'] = $director;
                $db['schools'][$idx]['phone'] = $phone !== '' ? $phone : '-';
                $db['schools'][$idx]['subdistrict'] = $subdistrict;
                $db['schools'][$idx]['district'] = $district;
                $db['schools'][$idx]['province'] = $province;
                $db['schools'][$idx]['postalCode'] = $postalCode;
                if ($password !== '') {
                    $db['schools'][$idx]['passwordHash'] = password_hash($password, PASSWORD_DEFAULT);
                    unset($db['schools'][$idx]['password']);
                }
                $updated = true;
                break;
            }
        }
        if (!$updated) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลโรงเรียน']);
        }

        $_SESSION['auth']['displayName'] = $name;
        persistDbOrFail($db);
        $msg = $password !== ''
            ? 'บันทึกข้อมูลโรงเรียนและเปลี่ยนรหัสผ่านเรียบร้อยแล้ว'
            : 'บันทึกข้อมูลโรงเรียนเรียบร้อยแล้ว';
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'delete_admin_school': {
        requireRoles(['admin']);
        $id = trim((string)($body['id'] ?? ''));
        $before = count($db['schools']);
        $db['schools'] = array_values(array_filter($db['schools'], static function ($s) use ($id) {
            return ($s['id'] ?? '') !== $id;
        }));
        if (count($db['schools']) === $before) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลโรงเรียน']);
        }
        $removedRegIds = [];
        $db['registrations'] = array_values(array_filter($db['registrations'], static function ($r) use ($id, &$removedRegIds) {
            if (($r['schoolId'] ?? '') === $id) {
                $removedRegIds[] = (string)($r['id'] ?? '');
                return false;
            }
            return true;
        }));
        foreach ($removedRegIds as $rId) {
            unset(
                $db['scores'][$rId],
                $db['scoreCriteriaDetails'][$rId],
                $db['roundScores'][$rId],
                $db['roundScoreCriteriaDetails'][$rId],
                $db['checkIns'][$rId],
                $db['absentRegs'][$rId],
                $db['recusedJudges'][$rId],
                $db['tieBreakNotes'][$rId],
                $db['dharmaQuizSheets'][$rId]
            );
            removeRegFromPhpCompetitionOrders($db, $rId);
        }
        persistDbOrFail($db);
        jsonResponse(200, ['ok' => true, 'message' => 'ลบโรงเรียนเรียบร้อยแล้ว', 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'save_admin_judge': {
        requireRoles(['admin']);
        $id = isset($body['id']) && is_string($body['id']) && trim($body['id']) !== '' ? trim($body['id']) : null;
        $username = trim((string)($body['username'] ?? ''));
        $password = trim((string)($body['password'] ?? ''));
        $pin = normalizePhpPinDigits($body['pin'] ?? '');
        $name = trim((string)($body['name'] ?? ''));
        $rawPhone = trim((string)($body['phone'] ?? ''));
        $phone = function_exists('mb_substr') ? mb_substr($rawPhone, 0, 30, 'UTF-8') : substr($rawPhone, 0, 30);
        $phoneLast6 = derivePhpPinFromPhoneLast6($phone);
        $position = trim((string)($body['position'] ?? 'กรรมการตัดสิน')) ?: 'กรรมการตัดสิน';
        $compId = normalizeJudgePanelCompetitionId(trim((string)($body['competitionId'] ?? 'comp-1')));
        $level = trim((string)($body['level'] ?? ''));
        $schoolId = trim((string)($body['schoolId'] ?? ''));
        $photoUrl = saveValidatedImageDataUrl((string)($body['photoUrl'] ?? ''), 'jdg', 'judges');

        $comp = findCompetition($compId);
        if (!$comp || !in_array($level, $comp['levels'], true)) {
            jsonResponse(400, ['ok' => false, 'error' => 'รายการแข่งขันหรือระดับชั้นไม่ถูกต้อง']);
        }
        if ($username === '' || $name === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอก Username และชื่อ-นามสกุลกรรมการ']);
        }
        if ($pin !== '' && !preg_match('/^\d{4,6}$/', $pin)) {
            jsonResponse(400, ['ok' => false, 'error' => 'รหัส PIN สำหรับสแกน QR ต้องเป็นตัวเลข 4–6 หลักเท่านั้น']);
        }
        if ($schoolId !== '') {
            $schoolFound = false;
            foreach ($db['schools'] as $sch) {
                if (($sch['id'] ?? '') === $schoolId) {
                    $schoolFound = true;
                    break;
                }
            }
            if (!$schoolFound) {
                $schoolId = '';
            }
        }
        foreach ($db['judges'] as $jdg) {
            if (($jdg['id'] ?? '') !== $id && trim((string)($jdg['username'] ?? '')) === $username) {
                jsonResponse(409, ['ok' => false, 'error' => 'Username กรรมการนี้มีอยู่ในระบบแล้ว']);
            }
        }
        $oldJudgePhoto = '';
        if ($id !== null) {
            $updated = false;
            foreach ($db['judges'] as $idx => $jdg) {
                if (($jdg['id'] ?? '') === $id) {
                    $oldJudgePhoto = (string)($jdg['photoUrl'] ?? '');
                    $prevPhone = trim((string)($jdg['phone'] ?? ''));
                    $autoPinFromChangedPhone = ($pin === '' && $phone !== '' && $phone !== $prevPhone) ? $phoneLast6 : '';
                    $resolvedPin = $pin !== '' ? $pin : $autoPinFromChangedPhone;
                    $db['judges'][$idx]['username'] = $username;
                    $db['judges'][$idx]['name'] = $name;
                    $db['judges'][$idx]['phone'] = $phone;
                    $db['judges'][$idx]['position'] = $position;
                    $db['judges'][$idx]['competitionId'] = $compId;
                    $db['judges'][$idx]['level'] = $level;
                    $db['judges'][$idx]['schoolId'] = $schoolId;
                    $db['judges'][$idx]['photoUrl'] = $photoUrl;
                    if ($password !== '') {
                        $db['judges'][$idx]['passwordHash'] = password_hash($password, PASSWORD_DEFAULT);
                        unset($db['judges'][$idx]['password']);
                    }
                    if (empty($db['judges'][$idx]['qrToken'])) {
                        $db['judges'][$idx]['qrToken'] = generateJudgeQrToken();
                    }
                    if ($resolvedPin !== '') {
                        $db['judges'][$idx]['pinHash'] = password_hash($resolvedPin, PASSWORD_DEFAULT);
                        clearPhpJudgePinFailures($id);
                    } elseif (empty($db['judges'][$idx]['pinHash'])) {
                        $db['judges'][$idx]['pinHash'] = password_hash($phoneLast6 !== '' ? $phoneLast6 : '1234', PASSWORD_DEFAULT);
                    }
                    $updated = true;
                    break;
                }
            }
            if (!$updated) {
                jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลกรรมการ']);
            }
            $msg = 'อัปเดตข้อมูลกรรมการตัดสินเรียบร้อยแล้ว';
        } else {
            if ($password === '') {
                $password = '1234';
            }
            $initialPin = $pin !== '' ? $pin : ($phoneLast6 !== '' ? $phoneLast6 : '1234');
            $db['judges'][] = [
                'id' => 'jdg-' . bin2hex(random_bytes(4)),
                'username' => $username,
                'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
                'name' => $name,
                'phone' => $phone,
                'position' => $position,
                'competitionId' => $compId,
                'level' => $level,
                'schoolId' => $schoolId,
                'photoUrl' => $photoUrl,
                'qrToken' => generateJudgeQrToken(),
                'pinHash' => password_hash($initialPin, PASSWORD_DEFAULT),
            ];
            $msg = 'เพิ่มกรรมการตัดสินเรียบร้อยแล้ว';
        }
        persistDbOrFail($db);
        if ($oldJudgePhoto !== '' && $oldJudgePhoto !== $photoUrl) {
            deleteLocalUploadIfUnused($oldJudgePhoto, $db);
        }
        prunePhpOrphanPersonUploads($db, 1800);
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'regenerate_judge_qr': {
        requireRoles(['admin']);
        $id = trim((string)($body['id'] ?? ''));
        $foundIdx = null;
        foreach ($db['judges'] as $idx => $jdg) {
            if (($jdg['id'] ?? '') === $id) {
                $foundIdx = $idx;
                break;
            }
        }
        if ($foundIdx === null) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลกรรมการ']);
        }
        $db['judges'][$foundIdx]['qrToken'] = generateJudgeQrToken();
        clearPhpJudgePinFailures($id);
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => 'ออกรหัส QR ใหม่สำหรับกรรมการเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'delete_admin_judge': {
        requireRoles(['admin']);
        $id = trim((string)($body['id'] ?? ''));
        $before = count($db['judges']);
        $removedPhoto = '';
        $db['judges'] = array_values(array_filter($db['judges'], static function ($j) use ($id, &$removedPhoto) {
            if (($j['id'] ?? '') === $id) {
                $removedPhoto = (string)($j['photoUrl'] ?? '');
                return false;
            }
            return true;
        }));
        if (count($db['judges']) === $before) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลกรรมการ']);
        }
        clearPhpJudgePinFailures($id);
        persistDbOrFail($db);
        if ($removedPhoto !== '') {
            deleteLocalUploadIfUnused($removedPhoto, $db);
        }
        jsonResponse(200, ['ok' => true, 'message' => 'ลบกรรมการตัดสินเรียบร้อยแล้ว', 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'save_admin_manager': {
        requireRoles(['admin']);
        $id = isset($body['id']) && is_string($body['id']) && trim($body['id']) !== '' ? trim($body['id']) : null;
        $username = trim((string)($body['username'] ?? ''));
        $password = trim((string)($body['password'] ?? ''));
        $name = trim((string)($body['name'] ?? ''));
        $phone = trim((string)($body['phone'] ?? '')) ?: '-';

        if ($username === '' || $name === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอก Username และชื่อ-นามสกุลผู้จัดการแข่งขัน']);
        }
        if ($id === null && safeStrLen($password) < 4) {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากำหนดรหัสผ่านอย่างน้อย 4 ตัวอักษร']);
        }
        if ($id !== null && $password !== '' && safeStrLen($password) < 4) {
            jsonResponse(400, ['ok' => false, 'error' => 'รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร']);
        }
        foreach (($db['managers'] ?? []) as $mgr) {
            if (($mgr['id'] ?? '') !== $id && trim((string)($mgr['username'] ?? '')) === $username) {
                jsonResponse(409, ['ok' => false, 'error' => 'Username ผู้จัดการแข่งขันนี้มีอยู่ในระบบแล้ว']);
            }
        }

        if (!isset($db['managers']) || !is_array($db['managers'])) {
            $db['managers'] = [];
        }

        if ($id !== null) {
            $updated = false;
            foreach ($db['managers'] as $idx => $mgr) {
                if (($mgr['id'] ?? '') === $id) {
                    $db['managers'][$idx]['username'] = $username;
                    $db['managers'][$idx]['name'] = $name;
                    $db['managers'][$idx]['phone'] = $phone;
                    if ($password !== '') {
                        $db['managers'][$idx]['passwordHash'] = password_hash($password, PASSWORD_DEFAULT);
                    }
                    $updated = true;
                    break;
                }
            }
            if (!$updated) {
                jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลผู้จัดการแข่งขัน']);
            }
            $msg = 'อัปเดตข้อมูลผู้จัดการแข่งขันเรียบร้อยแล้ว';
        } else {
            $db['managers'][] = [
                'id' => 'mgr-' . bin2hex(random_bytes(4)),
                'username' => $username,
                'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
                'name' => $name,
                'phone' => $phone,
            ];
            $msg = 'เพิ่มผู้จัดการแข่งขันเรียบร้อยแล้ว';
        }

        persistDbOrFail($db);
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'delete_admin_manager': {
        requireRoles(['admin']);
        $id = trim((string)($body['id'] ?? ''));
        $list = $db['managers'] ?? [];
        $before = count($list);
        $db['managers'] = array_values(array_filter($list, static function ($m) use ($id) {
            return ($m['id'] ?? '') !== $id;
        }));
        if (count($db['managers']) === $before) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลผู้จัดการแข่งขัน']);
        }
        persistDbOrFail($db);
        jsonResponse(200, ['ok' => true, 'message' => 'ลบผู้จัดการแข่งขันเรียบร้อยแล้ว', 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'save_admin_registrar': {
        requireRoles(['admin']);
        $id = isset($body['id']) && is_string($body['id']) && trim($body['id']) !== '' ? trim($body['id']) : null;
        $username = trim((string)($body['username'] ?? ''));
        $password = trim((string)($body['password'] ?? ''));
        $name = trim((string)($body['name'] ?? ''));
        $phone = trim((string)($body['phone'] ?? '')) ?: '-';

        if ($username === '' || $name === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอก Username และชื่อ-นามสกุลเจ้าหน้าที่ลงทะเบียน']);
        }
        if ($id === null && safeStrLen($password) < 4) {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากำหนดรหัสผ่านอย่างน้อย 4 ตัวอักษร']);
        }
        if ($id !== null && $password !== '' && safeStrLen($password) < 4) {
            jsonResponse(400, ['ok' => false, 'error' => 'รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร']);
        }
        foreach (($db['registrars'] ?? []) as $regUser) {
            if (($regUser['id'] ?? '') !== $id && trim((string)($regUser['username'] ?? '')) === $username) {
                jsonResponse(409, ['ok' => false, 'error' => 'Username เจ้าหน้าที่ลงทะเบียนนี้มีอยู่ในระบบแล้ว']);
            }
        }

        if (!isset($db['registrars']) || !is_array($db['registrars'])) {
            $db['registrars'] = [];
        }

        if ($id !== null) {
            $updated = false;
            foreach ($db['registrars'] as $idx => $regUser) {
                if (($regUser['id'] ?? '') === $id) {
                    $db['registrars'][$idx]['username'] = $username;
                    $db['registrars'][$idx]['name'] = $name;
                    $db['registrars'][$idx]['phone'] = $phone;
                    if ($password !== '') {
                        $db['registrars'][$idx]['passwordHash'] = password_hash($password, PASSWORD_DEFAULT);
                    }
                    $updated = true;
                    break;
                }
            }
            if (!$updated) {
                jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลเจ้าหน้าที่ลงทะเบียน']);
            }
            $msg = 'อัปเดตข้อมูลเจ้าหน้าที่ลงทะเบียนเรียบร้อยแล้ว';
        } else {
            $db['registrars'][] = [
                'id' => 'regu-' . bin2hex(random_bytes(4)),
                'username' => $username,
                'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
                'name' => $name,
                'phone' => $phone,
            ];
            $msg = 'เพิ่มเจ้าหน้าที่ลงทะเบียนเรียบร้อยแล้ว';
        }

        persistDbOrFail($db);
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'delete_admin_registrar': {
        requireRoles(['admin']);
        $id = trim((string)($body['id'] ?? ''));
        $list = $db['registrars'] ?? [];
        $before = count($list);
        $db['registrars'] = array_values(array_filter($list, static function ($r) use ($id) {
            return ($r['id'] ?? '') !== $id;
        }));
        if (count($db['registrars']) === $before) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลเจ้าหน้าที่ลงทะเบียน']);
        }
        persistDbOrFail($db);
        jsonResponse(200, ['ok' => true, 'message' => 'ลบเจ้าหน้าที่ลงทะเบียนเรียบร้อยแล้ว', 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'save_organizing_committee': {
        requireRoles(['admin', 'manager']);
        $id = isset($body['id']) && is_string($body['id']) && trim($body['id']) !== '' ? trim($body['id']) : null;
        $name = trim((string)preg_replace('/\s+/u', ' ', (string)($body['name'] ?? '')));
        $position = trim((string)preg_replace('/\s+/u', ' ', (string)($body['position'] ?? 'กรรมการจัดงาน')));
        if ($position === '') {
            $position = 'กรรมการจัดงาน';
        }
        $duty = trim((string)preg_replace('/\s+/u', ' ', (string)($body['duty'] ?? '')));
        $organization = trim((string)preg_replace('/\s+/u', ' ', (string)($body['organization'] ?? '')));
        $phone = trim((string)preg_replace('/\s+/u', ' ', (string)($body['phone'] ?? '')));
        if ($name === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณากรอกชื่อ-นามสกุลกรรมการจัดงาน']);
        }
        $clip = static function (string $s, int $max): string {
            return function_exists('mb_substr') ? mb_substr($s, 0, $max, 'UTF-8') : substr($s, 0, $max);
        };
        $name = $clip($name, 120);
        $position = $clip($position, 120);
        $duty = $clip($duty, 200);
        $organization = $clip($organization, 180);
        $phone = $clip($phone, 30);

        $rawPhoto = trim((string)($body['photoUrl'] ?? ''));
        $photoUrl = $rawPhoto !== '' ? saveValidatedImageDataUrl($rawPhoto, 'org', 'judges') : '';
        if (!isset($db['organizingCommittee']) || !is_array($db['organizingCommittee'])) {
            $db['organizingCommittee'] = [];
        }

        $oldPhoto = '';
        $savedMember = null;
        $msg = '';
        if ($id !== null) {
            $foundIdx = -1;
            foreach ($db['organizingCommittee'] as $idx => $mem) {
                if (is_array($mem) && (string)($mem['id'] ?? '') === $id) {
                    $foundIdx = $idx;
                    break;
                }
            }
            if ($foundIdx < 0) {
                jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลกรรมการจัดงานที่ต้องการแก้ไข']);
            }
            $existing = $db['organizingCommittee'][$foundIdx];
            $oldPhoto = (string)($existing['photoUrl'] ?? '');
            $nextPhoto = $photoUrl !== '' ? $photoUrl : ($rawPhoto === '' ? '' : $oldPhoto);
            $savedMember = [
                'id' => $id,
                'name' => $name,
                'position' => $position,
                'duty' => $duty,
                'organization' => $organization,
                'phone' => $phone,
                'photoUrl' => $nextPhoto,
                'createdAt' => (string)($existing['createdAt'] ?? date('c')),
            ];
            $db['organizingCommittee'][$foundIdx] = $savedMember;
            $msg = 'แก้ไขข้อมูลกรรมการจัดงานเรียบร้อยแล้ว';
        } else {
            $savedMember = [
                'id' => 'org-' . time() . '-' . bin2hex(random_bytes(2)),
                'name' => $name,
                'position' => $position,
                'duty' => $duty,
                'organization' => $organization,
                'phone' => $phone,
                'photoUrl' => $photoUrl,
                'createdAt' => date('c'),
            ];
            $db['organizingCommittee'][] = $savedMember;
            $msg = 'เพิ่มรายชื่อกรรมการจัดงานเรียบร้อยแล้ว';
        }

        persistDbOrFail($db);
        if ($oldPhoto !== '' && $oldPhoto !== $savedMember['photoUrl']) {
            deleteLocalUploadIfUnused($oldPhoto, $db);
        }
        prunePhpOrphanPersonUploads($db, 1800, false);
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'member' => $savedMember, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'delete_organizing_committee': {
        requireRoles(['admin', 'manager']);
        $id = trim((string)($body['id'] ?? ''));
        if (!isset($db['organizingCommittee']) || !is_array($db['organizingCommittee'])) {
            $db['organizingCommittee'] = [];
        }
        $target = null;
        $nextList = [];
        foreach ($db['organizingCommittee'] as $mem) {
            if (is_array($mem) && (string)($mem['id'] ?? '') === $id) {
                $target = $mem;
            } else {
                $nextList[] = $mem;
            }
        }
        if ($target === null) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลกรรมการจัดงานที่ต้องการลบ']);
        }
        $db['organizingCommittee'] = array_values($nextList);
        persistDbOrFail($db);
        if (!empty($target['photoUrl']) && is_string($target['photoUrl'])) {
            deleteLocalUploadIfUnused($target['photoUrl'], $db);
        }
        jsonResponse(200, ['ok' => true, 'message' => 'ลบรายชื่อกรรมการจัดงานเรียบร้อยแล้ว', 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'save_admin_settings': {
        requireRoles(['admin']);
        if (isset($body['registrationOpen'])) {
            $db['registrationOpen'] = (bool)$body['registrationOpen'];
        }
        if (isset($body['newsTicker']) && is_array($body['newsTicker'])) {
            $currentTicker = mergeNewsTicker($db['newsTicker'] ?? null);
            $nt = $body['newsTicker'];
            $nextEnabled = array_key_exists('enabled', $nt) ? (bool)$nt['enabled'] : $currentTicker['enabled'];
            $nextText = array_key_exists('text', $nt)
                ? trim((string)preg_replace('/\s+/u', ' ', (string)$nt['text']))
                : $currentTicker['text'];
            if (function_exists('mb_substr')) {
                $nextText = mb_substr($nextText, 0, 800, 'UTF-8');
            } else {
                $nextText = substr($nextText, 0, 800);
            }
            $db['newsTicker'] = [
                'enabled' => $nextEnabled,
                'text' => $nextText,
            ];
        }
        if (array_key_exists('announcementBoardEnabled', $body) && is_bool($body['announcementBoardEnabled'])) {
            $curBoard = mergeAnnouncementBoard($db['announcementBoard'] ?? null);
            $curBoard['enabled'] = (bool)$body['announcementBoardEnabled'];
            $db['announcementBoard'] = $curBoard;
        }
        if (isset($body['menuPermissions']) && is_array($body['menuPermissions'])) {
            foreach ($body['menuPermissions'] as $k => $v) {
                if (isset($db['menuPermissions'][$k])) {
                    $db['menuPermissions'][$k] = (bool)$v;
                }
            }
        }
        if (isset($body['adminCredentials']) && is_array($body['adminCredentials'])) {
            $c = $body['adminCredentials'];
            $curPass = trim((string)($c['currentPass'] ?? ''));
            $newUser = trim((string)($c['newUsername'] ?? ''));
            $newDisplay = trim((string)($c['newDisplayName'] ?? ''));
            $newPass = trim((string)($c['newPass'] ?? ''));
            $hash = (string)($db['adminCredentials']['passwordHash'] ?? '');
            $legacyPass = (string)($db['adminCredentials']['password'] ?? '');
            $curOk = ($hash !== '' && password_verify($curPass, $hash))
                || ($legacyPass !== '' && hash_equals($legacyPass, $curPass));

            if (!$curOk) {
                jsonResponse(400, ['ok' => false, 'error' => 'รหัสผ่านปัจจุบันไม่ถูกต้อง']);
            }
            if ($newUser === '') {
                jsonResponse(400, ['ok' => false, 'error' => 'กรุณาระบุชื่อผู้ใช้ใหม่']);
            }
            $db['adminCredentials']['username'] = $newUser;
            if ($newDisplay !== '') {
                $db['adminCredentials']['displayName'] = $newDisplay;
                $_SESSION['auth']['displayName'] = $newDisplay;
            }
            if ($newPass !== '') {
                if (safeStrLen($newPass) < 4) {
                    jsonResponse(400, ['ok' => false, 'error' => 'รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร']);
                }
                $db['adminCredentials']['passwordHash'] = password_hash($newPass, PASSWORD_DEFAULT);
                unset($db['adminCredentials']['password']);
            }
        }
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => 'บันทึกการตั้งค่าระบบเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_background': {
        requireRoles(['admin']);
        $key = trim((string)($body['key'] ?? ''));
        $allowedKeys = ['bannerBgUrl', 'cardLogoUrl', 'studentCardBgUrl', 'coachCardBgUrl', 'judgeCardBgUrl', 'organizerCardBgUrl', 'certBgUrl'];
        if (!in_array($key, $allowedKeys, true)) {
            jsonResponse(400, ['ok' => false, 'error' => 'ประเภทพื้นหลังไม่ถูกต้อง']);
        }
        $dataUrl = (string)($body['dataUrl'] ?? '');
        $oldUrl = (string)($db['backgrounds'][$key] ?? '');
        if ($dataUrl === '') {
            $db['backgrounds'][$key] = '';
            persistDbOrFail($db);
            deleteLocalUploadIfUnused($oldUrl, $db);
            jsonResponse(200, ['ok' => true, 'message' => 'ลบรูปภาพพื้นหลังเรียบร้อยแล้ว', 'state' => buildClientPayload($db, $_SESSION['auth'])]);
        }
        $savedPath = saveValidatedImageDataUrl($dataUrl, 'bg_' . $key, 'backgrounds');
        if ($savedPath === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'ไฟล์รูปภาพไม่ถูกต้องหรือมีขนาดใหญ่เกินไป']);
        }
        $db['backgrounds'][$key] = $savedPath;
        persistDbOrFail($db);
        if ($oldUrl !== '' && $oldUrl !== $savedPath) {
            deleteLocalUploadIfUnused($oldUrl, $db);
        }
        jsonResponse(200, ['ok' => true, 'message' => 'อัปโหลดรูปภาพพื้นหลังเรียบร้อยแล้ว', 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'delete_document': {
        requireRoles(['admin']);
        $key = trim((string)($body['key'] ?? ''));
        if (!in_array($key, DOCUMENT_KEYS, true)) {
            jsonResponse(400, ['ok' => false, 'error' => 'ประเภทเอกสารไม่ถูกต้อง']);
        }
        $defaults = getDefaultDocuments();
        $oldUrl = (string)($db['documents'][$key]['fileUrl'] ?? '');
        $currentVisible = array_key_exists('visible', $db['documents'][$key] ?? []) ? (bool)$db['documents'][$key]['visible'] : true;
        $db['documents'][$key] = $defaults[$key];
        $db['documents'][$key]['visible'] = $currentVisible;
        persistDbOrFail($db);
        if ($oldUrl !== '') {
            deleteLocalUploadIfUnused($oldUrl, $db);
        }
        jsonResponse(200, [
            'ok' => true,
            'message' => 'ลบไฟล์เอกสาร "' . $defaults[$key]['title'] . '" เรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'set_document_visibility': {
        requireRoles(['admin']);
        $key = trim((string)($body['key'] ?? ''));
        if (!in_array($key, DOCUMENT_KEYS, true)) {
            jsonResponse(400, ['ok' => false, 'error' => 'ประเภทเอกสารไม่ถูกต้อง']);
        }
        if (!array_key_exists('visible', $body) || !is_bool($body['visible'])) {
            jsonResponse(400, ['ok' => false, 'error' => 'ค่าสถานะการแสดงผลไม่ถูกต้อง']);
        }
        $visible = (bool)$body['visible'];
        $defaults = getDefaultDocuments();
        $existing = is_array($db['documents'][$key] ?? null) ? $db['documents'][$key] : $defaults[$key];
        $db['documents'][$key] = array_merge($defaults[$key], $existing, [
            'key' => $key,
            'title' => $defaults[$key]['title'],
            'visible' => $visible,
        ]);
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => ($visible ? 'เปิดแสดงผล' : 'ซ่อน') . 'รายการ "' . $defaults[$key]['title'] . '" ในเมนูดาวน์โหลดเอกสารเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_announcement': {
        requireRoles(['admin']);
        $id = isset($body['id']) && is_string($body['id']) && trim($body['id']) !== '' ? trim($body['id']) : null;
        $rawTitle = trim((string)($body['title'] ?? ''));
        $title = function_exists('mb_substr') ? mb_substr($rawTitle, 0, 180, 'UTF-8') : substr($rawTitle, 0, 180);
        $rawDesc = trim((string)($body['description'] ?? ''));
        $description = function_exists('mb_substr') ? mb_substr($rawDesc, 0, 600, 'UTF-8') : substr($rawDesc, 0, 600);
        $mediaType = (($body['mediaType'] ?? '') === 'video') ? 'video' : 'image';
        $rawMediaUrl = trim((string)($body['mediaUrl'] ?? ''));
        $visible = array_key_exists('visible', $body) && is_bool($body['visible']) ? (bool)$body['visible'] : true;

        if ($title === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณาระบุหัวข้อประกาศ']);
        }
        $resolvedMediaUrl = '';
        if ($mediaType === 'image' && preg_match('/^data:image\/(png|jpeg|jpg|gif|webp);base64,/i', $rawMediaUrl)) {
            $resolvedMediaUrl = saveValidatedImageDataUrl($rawMediaUrl, 'ann', 'announcements');
        } else {
            $resolvedMediaUrl = sanitizePhpAnnouncementUrl($rawMediaUrl, $mediaType);
        }
        if ($resolvedMediaUrl === '') {
            jsonResponse(400, [
                'ok' => false,
                'error' => $mediaType === 'image'
                    ? 'กรุณาอัปโหลดรูปภาพหรือระบุลิงก์รูปภาพ (HTTPS) ที่ถูกต้อง'
                    : 'กรุณาอัปโหลดไฟล์วีดีโอ (MP4/WebM/MOV) หรือระบุลิงก์วีดีโอ/YouTube (HTTPS) ที่ถูกต้อง',
            ]);
        }

        $board = mergeAnnouncementBoard($db['announcementBoard'] ?? null);
        $oldMediaUrl = '';
        if ($id !== null) {
            $foundIdx = -1;
            foreach ($board['items'] as $idx => $it) {
                if (($it['id'] ?? '') === $id) {
                    $foundIdx = $idx;
                    break;
                }
            }
            if ($foundIdx === -1) {
                jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบประกาศที่ต้องการแก้ไข']);
            }
            $oldMediaUrl = (string)($board['items'][$foundIdx]['mediaUrl'] ?? '');
            $board['items'][$foundIdx] = array_merge($board['items'][$foundIdx], [
                'title' => $title,
                'description' => $description,
                'mediaType' => $mediaType,
                'mediaUrl' => $resolvedMediaUrl,
                'visible' => $visible,
            ]);
            $msg = 'แก้ไขประกาศเรียบร้อยแล้ว';
        } else {
            array_unshift($board['items'], [
                'id' => 'ann-' . round(microtime(true) * 1000) . '-' . bin2hex(random_bytes(2)),
                'title' => $title,
                'description' => $description,
                'mediaType' => $mediaType,
                'mediaUrl' => $resolvedMediaUrl,
                'visible' => $visible,
                'createdAt' => gmdate('c'),
            ]);
            $msg = 'เพิ่มประกาศลงข่าวสารและประกาศเรียบร้อยแล้ว';
        }

        $db['announcementBoard'] = $board;
        persistDbOrFail($db);
        if ($oldMediaUrl !== '' && $oldMediaUrl !== $resolvedMediaUrl) {
            deleteLocalUploadIfUnused($oldMediaUrl, $db);
        }
        jsonResponse(200, [
            'ok' => true,
            'message' => $msg,
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'delete_announcement': {
        requireRoles(['admin']);
        $id = trim((string)($body['id'] ?? ''));
        $board = mergeAnnouncementBoard($db['announcementBoard'] ?? null);
        $target = null;
        $nextItems = [];
        foreach ($board['items'] as $it) {
            if (($it['id'] ?? '') === $id) {
                $target = $it;
            } else {
                $nextItems[] = $it;
            }
        }
        if ($target === null) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบประกาศที่ต้องการลบ']);
        }
        $board['items'] = $nextItems;
        $db['announcementBoard'] = $board;
        persistDbOrFail($db);
        if (!empty($target['mediaUrl'])) {
            deleteLocalUploadIfUnused((string)$target['mediaUrl'], $db);
        }
        jsonResponse(200, [
            'ok' => true,
            'message' => 'ลบประกาศเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'toggle_announcement_visibility': {
        requireRoles(['admin']);
        $id = trim((string)($body['id'] ?? ''));
        $board = mergeAnnouncementBoard($db['announcementBoard'] ?? null);
        $foundIdx = -1;
        foreach ($board['items'] as $idx => $it) {
            if (($it['id'] ?? '') === $id) {
                $foundIdx = $idx;
                break;
            }
        }
        if ($foundIdx === -1) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบประกาศที่ต้องการปรับสถานะ']);
        }
        $nextVisible = array_key_exists('visible', $body) && is_bool($body['visible'])
            ? (bool)$body['visible']
            : empty($board['items'][$foundIdx]['visible']);
        $board['items'][$foundIdx]['visible'] = $nextVisible;
        $db['announcementBoard'] = $board;
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => $nextVisible ? 'แสดงประกาศบนหน้าแรกแล้ว' : 'ซ่อนประกาศนี้ชั่วคราวแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'move_announcement': {
        requireRoles(['admin']);
        $id = trim((string)($body['id'] ?? ''));
        $dir = (($body['direction'] ?? '') === 'down') ? 1 : -1;
        $board = mergeAnnouncementBoard($db['announcementBoard'] ?? null);
        $foundIdx = -1;
        foreach ($board['items'] as $idx => $it) {
            if (($it['id'] ?? '') === $id) {
                $foundIdx = $idx;
                break;
            }
        }
        if ($foundIdx === -1) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบประกาศ']);
        }
        $swapIdx = $foundIdx + $dir;
        if ($swapIdx >= 0 && $swapIdx < count($board['items'])) {
            $tmp = $board['items'][$foundIdx];
            $board['items'][$foundIdx] = $board['items'][$swapIdx];
            $board['items'][$swapIdx] = $tmp;
            $db['announcementBoard'] = $board;
            persistDbOrFail($db);
        }
        jsonResponse(200, [
            'ok' => true,
            'message' => 'จัดลำดับประกาศเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_judge_scores': {
        requireRoles(['judge']);
        $judgeId = (string)($_SESSION['auth']['judgeId'] ?? '');
        $judge = null;
        foreach ($db['judges'] as $jdg) {
            if (($jdg['id'] ?? '') === $judgeId) {
                $judge = $jdg;
                break;
            }
        }
        if (!$judge) {
            jsonResponse(403, ['ok' => false, 'error' => 'ไม่พบข้อมูลกรรมการ']);
        }

        $entries = is_array($body['entries'] ?? null) ? $body['entries'] : [];
        if (count($entries) === 0) {
            jsonResponse(400, ['ok' => false, 'error' => 'ไม่มีข้อมูลคะแนนที่จะบันทึก']);
        }

        $reqCompId = isset($body['competitionId']) && is_string($body['competitionId']) && trim($body['competitionId']) !== ''
            ? trim($body['competitionId'])
            : (string)$judge['competitionId'];
        if (!isSameJudgePanelCompetition((string)$judge['competitionId'], $reqCompId)) {
            jsonResponse(403, ['ok' => false, 'error' => 'ไม่มีสิทธิ์ลงคะแนนในรายการแข่งขันนี้']);
        }
        $compId = $reqCompId;
        $level = (string)$judge['level'];
        $metaKey = $compId . '__' . $level;
        if (!empty($db['evalMeta'][$metaKey]['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถแก้ไขคะแนนได้']);
        }
        $judgeConfirmations = $db['evalMeta'][$metaKey]['judgeConfirmations'] ?? [];
        if (is_array($judgeConfirmations) && !empty($judgeConfirmations[(string)$judge['id']]['confirmedAt'])) {
            jsonResponse(403, [
                'ok' => false,
                'error' => 'ท่านได้ยืนยันการลงคะแนนเรียบร้อยแล้ว หากต้องการแก้ไขกรุณาแจ้งผู้ดูแลระบบหรือผู้จัดการแข่งขันเพื่อปลดล็อก',
            ]);
        }
        $isTwoRound = isTwoRoundCompetition($compId);
        $reqRound = (($body['round'] ?? 'qualifying') === 'final') ? 'final' : 'qualifying';
        $criteriaList = ($compId === 'comp-7')
            ? [['key' => 'correctAnswers', 'label' => 'จำนวนข้อสอบที่ตอบถูกต้อง', 'max' => 100]]
            : (is_array($db['customCriteriaByComp'][$compId] ?? null) ? $db['customCriteriaByComp'][$compId] : getDefaultCompetitionCriteria($compId));

        $regMap = [];
        foreach ($db['registrations'] as $r) {
            $regMap[(string)$r['id']] = $r;
        }
        $schoolNameMap = [];
        foreach (($db['schools'] ?? []) as $sch) {
            $schoolNameMap[(string)($sch['id'] ?? '')] = (string)($sch['name'] ?? 'ทีมนี้');
        }
        $confirmOverwrite = !empty($body['confirmOverwrite']);
        $actor = resolvePhpDharmaActor($_SESSION['auth'], $judge);

        if ($compId === 'comp-7' && !$confirmOverwrite) {
            $liveClaims = loadPhpDharmaClaims();
            foreach ($entries as $entry) {
                if (!is_array($entry)) continue;
                $regId = trim((string)($entry['registrationId'] ?? ''));
                $reg = $regMap[$regId] ?? null;
                if (!$reg || ($reg['competitionId'] ?? '') !== $compId || ($reg['level'] ?? '') !== $level) continue;
                if (!empty($db['absentRegs'][$regId]) || !empty($db['recusedJudges'][$regId][$judgeId])) continue;
                $rawCritScores = is_array($entry['criteria'] ?? null) ? $entry['criteria'] : [];
                $rawVal = $rawCritScores['correctAnswers'] ?? null;
                if ($rawVal === '' || $rawVal === null || !is_numeric($rawVal)) continue;

                $activeClaim = $liveClaims[$regId] ?? null;
                if (is_array($activeClaim) && ($activeClaim['actorId'] ?? '') !== $actor['actorId']) {
                    $schName = $schoolNameMap[(string)($reg['schoolId'] ?? '')] ?? 'ทีมนี้';
                    jsonResponse(409, [
                        'ok' => false,
                        'conflict' => true,
                        'conflictType' => 'in_progress',
                        'registrationId' => $regId,
                        'claim' => $activeClaim,
                        'error' => 'ไม่สามารถบันทึกทับได้: ขณะนี้ "' . ($activeClaim['judgeName'] ?? 'กรรมการท่านอื่น') . '" กำลังตรวจ "' . $schName . '" อยู่',
                        'state' => buildClientPayload($db, $_SESSION['auth']),
                    ]);
                }
                $existing = findPhpExistingDharmaGrader($db, $regId);
                if (!empty($existing['hasGraded']) && ($existing['actorId'] ?? '') !== $actor['actorId']) {
                    $schName = $schoolNameMap[(string)($reg['schoolId'] ?? '')] ?? 'ทีมนี้';
                    $scoreText = $existing['score'] !== null ? number_format((float)$existing['score'], 2, '.', '') : '-';
                    jsonResponse(409, [
                        'ok' => false,
                        'conflict' => true,
                        'conflictType' => 'already_graded',
                        'registrationId' => $regId,
                        'existingGraderName' => $existing['graderName'],
                        'existingScore' => $existing['score'],
                        'existingMethod' => $existing['method'],
                        'error' => '"' . $schName . '" ถูกตรวจและบันทึกคะแนนแล้วโดย "' . $existing['graderName'] . '" (' . $scoreText . ' คะแนน) ต้องการบันทึกทับหรือไม่?',
                        'state' => buildClientPayload($db, $_SESSION['auth']),
                    ]);
                }
            }
        }

        $dharmaTouchedRegIds = [];
        foreach ($entries as $entry) {
            if (!is_array($entry)) {
                continue;
            }
            $regId = trim((string)($entry['registrationId'] ?? ''));
            $reg = $regMap[$regId] ?? null;
            if (!$reg || ($reg['competitionId'] ?? '') !== $compId || ($reg['level'] ?? '') !== $level) {
                continue;
            }
            if (isPhpJudgeOwnSchoolRestricted($judge, $reg)) {
                jsonResponse(403, [
                    'ok' => false,
                    'error' => 'กรรมการที่สังกัดโรงเรียนเดียวกับผู้เข้าแข่งขันไม่มีสิทธิ์ลงคะแนนให้ทีมโรงเรียนของตนเอง (ยกเว้นกิจกรรมตอบปัญหาธรรมะ)',
                ]);
            }
            if (!empty($db['absentRegs'][$regId]) || !empty($db['recusedJudges'][$regId][$judgeId])) {
                continue;
            }
            $chkRec = $db['checkIns'][$regId] ?? null;
            $isCheckedIn = is_array($chkRec) && (!empty($chkRec['checkedIn']) || ($chkRec['status'] ?? '') === 'checked_in');
            if (!$isCheckedIn) {
                jsonResponse(400, ['ok' => false, 'error' => 'นักเรียน / โรงเรียน ยังไม่ได้ลงทะเบียน กรุณาลงทะเบียนกับเจ้าหน้าที่']);
            }
            $rawCritScores = is_array($entry['criteria'] ?? null) ? $entry['criteria'] : [];
            $detailOut = [];
            $total = 0.0;
            $hasAny = false;
            foreach ($criteriaList as $crit) {
                $cKey = (string)$crit['key'];
                $maxVal = (float)($crit['max'] ?? 100);
                if (isset($rawCritScores[$cKey]) && $rawCritScores[$cKey] !== '') {
                    $val = (float)$rawCritScores[$cKey];
                    if ($val < 0) $val = 0;
                    if ($val > $maxVal) $val = $maxVal;
                    $detailOut[$cKey] = round($val, 2);
                    $total += $detailOut[$cKey];
                    $hasAny = true;
                }
            }
            if ($hasAny) {
                if ($total > 100.0) {
                    jsonResponse(400, ['ok' => false, 'error' => 'คะแนนรวมต้องไม่เกิน 100 คะแนน']);
                }
                $totalRounded = round($total, 2);
                if ($isTwoRound) {
                    if (!isset($db['roundScores'][$regId]) || !is_array($db['roundScores'][$regId])) {
                        $db['roundScores'][$regId] = [];
                    }
                    if (!isset($db['roundScoreCriteriaDetails'][$regId]) || !is_array($db['roundScoreCriteriaDetails'][$regId])) {
                        $db['roundScoreCriteriaDetails'][$regId] = [];
                    }
                    if (
                        !isset($db['roundScores'][$regId]['qualifying'])
                        && $reqRound === 'final'
                        && !empty($db['scores'][$regId])
                    ) {
                        $db['roundScores'][$regId]['qualifying'] = $db['scores'][$regId];
                        if (!empty($db['scoreCriteriaDetails'][$regId])) {
                            $db['roundScoreCriteriaDetails'][$regId]['qualifying'] = $db['scoreCriteriaDetails'][$regId];
                        }
                    }
                    if (!isset($db['roundScores'][$regId][$reqRound]) || !is_array($db['roundScores'][$regId][$reqRound])) {
                        $db['roundScores'][$regId][$reqRound] = [];
                    }
                    if (!isset($db['roundScoreCriteriaDetails'][$regId][$reqRound]) || !is_array($db['roundScoreCriteriaDetails'][$regId][$reqRound])) {
                        $db['roundScoreCriteriaDetails'][$regId][$reqRound] = [];
                    }
                    $db['roundScores'][$regId][$reqRound][$judgeId] = $totalRounded;
                    $db['roundScoreCriteriaDetails'][$regId][$reqRound][$judgeId] = $detailOut;

                    $hasFinal = !empty($db['roundScores'][$regId]['final']);
                    $latestRound = $hasFinal ? 'final' : 'qualifying';
                    $db['scores'][$regId] = $db['roundScores'][$regId][$latestRound] ?? [];
                    $db['scoreCriteriaDetails'][$regId] = $db['roundScoreCriteriaDetails'][$regId][$latestRound] ?? [];
                } elseif ($compId === 'comp-7') {
                    $db['scores'][$regId] = [$judgeId => $totalRounded];
                    $db['scoreCriteriaDetails'][$regId] = [$judgeId => $detailOut];
                    unset($db['dharmaQuizSheets'][$regId]);
                    $dharmaTouchedRegIds[] = $regId;
                } else {
                    if (!isset($db['scores'][$regId]) || !is_array($db['scores'][$regId])) {
                        $db['scores'][$regId] = [];
                    }
                    if (!isset($db['scoreCriteriaDetails'][$regId]) || !is_array($db['scoreCriteriaDetails'][$regId])) {
                        $db['scoreCriteriaDetails'][$regId] = [];
                    }
                    $db['scores'][$regId][$judgeId] = $totalRounded;
                    $db['scoreCriteriaDetails'][$regId][$judgeId] = $detailOut;
                }
            }
        }

        $prevMeta = is_array($db['evalMeta'][$metaKey] ?? null) ? $db['evalMeta'][$metaKey] : [];
        $currentApproved = !empty($prevMeta['approved']);
        $db['evalMeta'][$metaKey] = array_merge($prevMeta, [
            'status' => 'judging',
            'approved' => $currentApproved,
        ]);
        persistDbKeepPublicCache($db);
        if (count($dharmaTouchedRegIds) > 0) {
            deletePhpDharmaClaimsByRegIds($dharmaTouchedRegIds);
        }
        $msg = $isTwoRound
            ? ('บันทึกคะแนน' . ($reqRound === 'final' ? 'รอบตัดสิน' : 'รอบคัดเลือก') . 'เรียบร้อยแล้ว (อัปเดตผลคะแนนล่าสุดสำหรับประกาศผลแล้ว)')
            : 'บันทึกคะแนนตัดสินเรียบร้อยแล้ว';
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'save_admin_scores': {
        requireRoles(['admin', 'manager']);
        $compId = trim((string)($body['competitionId'] ?? ''));
        $level = trim((string)($body['level'] ?? ''));
        $comp = findCompetition($compId);
        if (!$comp || !in_array($level, $comp['levels'], true)) {
            jsonResponse(400, ['ok' => false, 'error' => 'รายการแข่งขันหรือระดับชั้นไม่ถูกต้อง']);
        }
        $metaKey = $compId . '__' . $level;
        $prevMeta = is_array($db['evalMeta'][$metaKey] ?? null) ? $db['evalMeta'][$metaKey] : [];
        if (!empty($prevMeta['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถบันทึกหรือแก้ไขคะแนนได้']);
        }
        $entries = is_array($body['entries'] ?? null) ? $body['entries'] : [];
        if (count($entries) === 0) {
            jsonResponse(400, ['ok' => false, 'error' => 'ไม่มีข้อมูลคะแนนที่จะบันทึก']);
        }

        $isTwoRound = ($compId === 'comp-3' || $compId === 'comp-4');
        $isDharmaQuiz = ($compId === 'comp-7');
        $reqRound = (($body['round'] ?? 'qualifying') === 'final') ? 'final' : 'qualifying';
        $validJudgeIds = [];
        foreach ($db['judges'] as $j) {
            if (isSameJudgePanelCompetition((string)($j['competitionId'] ?? ''), $compId) && trim((string)($j['level'] ?? '')) === trim($level)) {
                $validJudgeIds[(string)$j['id']] = true;
            }
        }
        $regMap = [];
        foreach ($db['registrations'] as $r) {
            $regMap[(string)$r['id']] = $r;
        }
        $schoolNameMap = [];
        foreach (($db['schools'] ?? []) as $sch) {
            $schoolNameMap[(string)($sch['id'] ?? '')] = (string)($sch['name'] ?? 'ทีมนี้');
        }
        $confirmOverwrite = !empty($body['confirmOverwrite']);
        $actor = resolvePhpDharmaActor($_SESSION['auth'], null);

        if ($isDharmaQuiz && !$confirmOverwrite) {
            $liveClaims = loadPhpDharmaClaims();
            foreach ($entries as $entry) {
                if (!is_array($entry)) continue;
                $regId = trim((string)($entry['registrationId'] ?? ''));
                $reg = $regMap[$regId] ?? null;
                if (!$reg || ($reg['competitionId'] ?? '') !== $compId || trim((string)($reg['level'] ?? '')) !== trim($level)) continue;
                if (!empty($db['absentRegs'][$regId])) continue;
                $jScores = is_array($entry['judgeScores'] ?? null) ? $entry['judgeScores'] : [];
                foreach ($jScores as $jId => $rawVal) {
                    $jIdStr = (string)$jId;
                    $isDharmaDirectKey = ($jIdStr === 'admin' || $jIdStr === '__direct__');
                    if (!$isDharmaDirectKey && !isset($validJudgeIds[$jIdStr])) continue;
                    $isBlank = ($rawVal === '' || $rawVal === null);
                    $existing = findPhpExistingDharmaGrader($db, $regId);
                    $nextRounded = (!$isBlank && is_numeric($rawVal)) ? round((float)$rawVal, 2) : null;
                    $valueChanged = $isBlank
                        ? !empty($existing['hasGraded'])
                        : (empty($existing['hasGraded']) || $existing['score'] === null || abs((float)$existing['score'] - (float)$nextRounded) > 0.001);
                    if (!$valueChanged) continue;

                    $activeClaim = $liveClaims[$regId] ?? null;
                    if (is_array($activeClaim) && ($activeClaim['actorId'] ?? '') !== $actor['actorId']) {
                        $schName = $schoolNameMap[(string)($reg['schoolId'] ?? '')] ?? 'ทีมนี้';
                        jsonResponse(409, [
                            'ok' => false,
                            'conflict' => true,
                            'conflictType' => 'in_progress',
                            'registrationId' => $regId,
                            'claim' => $activeClaim,
                            'error' => 'ไม่สามารถบันทึกทับได้: ขณะนี้ "' . ($activeClaim['judgeName'] ?? 'กรรมการท่านอื่น') . '" กำลังตรวจ "' . $schName . '" อยู่',
                            'state' => buildClientPayload($db, $_SESSION['auth']),
                        ]);
                    }
                    if (!empty($existing['hasGraded']) && ($existing['actorId'] ?? '') !== '' && ($existing['actorId'] ?? '') !== $actor['actorId']) {
                        $schName = $schoolNameMap[(string)($reg['schoolId'] ?? '')] ?? 'ทีมนี้';
                        $scoreText = $existing['score'] !== null ? number_format((float)$existing['score'], 2, '.', '') : '-';
                        jsonResponse(409, [
                            'ok' => false,
                            'conflict' => true,
                            'conflictType' => 'already_graded',
                            'registrationId' => $regId,
                            'existingGraderName' => $existing['graderName'],
                            'existingScore' => $existing['score'],
                            'existingMethod' => $existing['method'],
                            'error' => '"' . $schName . '" ถูกตรวจและบันทึกแล้วโดย "' . $existing['graderName'] . '" (' . $scoreText . ' คะแนน) ต้องการบันทึกทับหรือไม่?',
                            'state' => buildClientPayload($db, $_SESSION['auth']),
                        ]);
                    }
                }
            }
        }

        $dharmaTouchedRegIds = [];
        foreach ($entries as $entry) {
            if (!is_array($entry)) continue;
            $regId = trim((string)($entry['registrationId'] ?? ''));
            $reg = $regMap[$regId] ?? null;
            if (!$reg || ($reg['competitionId'] ?? '') !== $compId || trim((string)($reg['level'] ?? '')) !== trim($level)) {
                continue;
            }
            if (!empty($db['absentRegs'][$regId])) {
                continue;
            }
            $jScores = is_array($entry['judgeScores'] ?? null) ? $entry['judgeScores'] : [];
            if (!isset($db['scores'][$regId]) || !is_array($db['scores'][$regId])) {
                $db['scores'][$regId] = [];
            }
            $excludedJudges = buildPhpExcludedJudgesForReg($db, $reg);
            if ($isTwoRound) {
                if (!isset($db['roundScores'][$regId]) || !is_array($db['roundScores'][$regId])) {
                    $db['roundScores'][$regId] = [];
                }
                if (!isset($db['roundScores'][$regId]['qualifying']) && $reqRound === 'final' && !empty($db['scores'][$regId])) {
                    $db['roundScores'][$regId]['qualifying'] = $db['scores'][$regId];
                }
                if (!isset($db['roundScores'][$regId][$reqRound]) || !is_array($db['roundScores'][$regId][$reqRound])) {
                    $db['roundScores'][$regId][$reqRound] = [];
                }
                foreach ($jScores as $jId => $rawVal) {
                    $jIdStr = (string)$jId;
                    if (!isset($validJudgeIds[$jIdStr])) continue;
                    if (!empty($excludedJudges[$jIdStr])) continue;
                    if ($rawVal === '' || $rawVal === null) {
                        unset($db['roundScores'][$regId][$reqRound][$jIdStr]);
                        if (isset($db['roundScoreCriteriaDetails'][$regId][$reqRound][$jIdStr])) {
                            unset($db['roundScoreCriteriaDetails'][$regId][$reqRound][$jIdStr]);
                        }
                    } elseif (is_numeric($rawVal)) {
                        $val = max(0.0, min(100.0, (float)$rawVal));
                        $db['roundScores'][$regId][$reqRound][$jIdStr] = round($val, 2);
                    }
                }
                $hasFinal = !empty($db['roundScores'][$regId]['final']);
                $latestRound = $hasFinal ? 'final' : 'qualifying';
                $db['scores'][$regId] = $db['roundScores'][$regId][$latestRound] ?? [];
            } elseif ($isDharmaQuiz) {
                foreach ($jScores as $jId => $rawVal) {
                    $jIdStr = (string)$jId;
                    $isDharmaDirectKey = ($jIdStr === 'admin' || $jIdStr === '__direct__');
                    if (!$isDharmaDirectKey && !isset($validJudgeIds[$jIdStr])) continue;
                    if (!$isDharmaDirectKey && !empty($excludedJudges[$jIdStr])) continue;
                    if ($rawVal === '' || $rawVal === null) {
                        unset($db['scores'][$regId], $db['scoreCriteriaDetails'][$regId], $db['dharmaQuizSheets'][$regId]);
                        $dharmaTouchedRegIds[] = $regId;
                    } elseif (is_numeric($rawVal)) {
                        $val = round(max(0.0, min(100.0, (float)$rawVal)), 2);
                        $existingBefore = findPhpExistingDharmaGrader($db, $regId);
                        $scoreChanged = empty($existingBefore['hasGraded'])
                            || $existingBefore['score'] === null
                            || abs((float)$existingBefore['score'] - $val) > 0.001;
                        if ($scoreChanged || empty($existingBefore['hasGraded'])) {
                            $targetGraderId = $isDharmaDirectKey
                                ? (currentRole() === 'manager' ? 'manager' : 'admin')
                                : $jIdStr;
                            $db['scores'][$regId] = [$targetGraderId => $val];
                            $db['scoreCriteriaDetails'][$regId] = [$targetGraderId => ['correctAnswers' => $val]];
                            unset($db['dharmaQuizSheets'][$regId]);
                        }
                        $dharmaTouchedRegIds[] = $regId;
                    }
                }
            } else {
                foreach ($jScores as $jId => $rawVal) {
                    $jIdStr = (string)$jId;
                    if (!isset($validJudgeIds[$jIdStr])) continue;
                    if (!empty($excludedJudges[$jIdStr])) continue;
                    if ($rawVal === '' || $rawVal === null) {
                        unset($db['scores'][$regId][$jIdStr]);
                        if (isset($db['scoreCriteriaDetails'][$regId][$jIdStr])) {
                            unset($db['scoreCriteriaDetails'][$regId][$jIdStr]);
                        }
                    } elseif (is_numeric($rawVal)) {
                        $val = max(0.0, min(100.0, (float)$rawVal));
                        $db['scores'][$regId][$jIdStr] = round($val, 2);
                    }
                }
            }
        }

        $db['evalMeta'][$metaKey] = array_merge($prevMeta, [
            'status' => 'judging',
            'approved' => false,
        ]);
        if (!empty($prevMeta['approved'])) {
            persistDbOrFail($db);
        } else {
            persistDbKeepPublicCache($db);
        }
        if ($isDharmaQuiz && count($dharmaTouchedRegIds) > 0) {
            deletePhpDharmaClaimsByRegIds($dharmaTouchedRegIds);
        }
        jsonResponse(200, ['ok' => true, 'message' => 'บันทึกผลคะแนนการแข่งขันเรียบร้อยแล้ว', 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'save_dharma_quiz_config': {
        requireRoles(['admin', 'manager', 'judge']);
        $role = currentRole();
        $judge = null;
        if ($role === 'judge') {
            $jId = (string)($_SESSION['auth']['judgeId'] ?? '');
            foreach (($db['judges'] ?? []) as $jdg) {
                if (($jdg['id'] ?? '') === $jId) {
                    $judge = $jdg;
                    break;
                }
            }
        }
        $isAllowed = ($role === 'admin' || $role === 'manager' || ($role === 'judge' && $judge && ($judge['competitionId'] ?? '') === 'comp-7' && isChairmanJudgePosition((string)($judge['position'] ?? ''))));
        if (!$isAllowed) {
            jsonResponse(403, ['ok' => false, 'error' => 'เฉพาะผู้ดูแลระบบ ผู้จัดการแข่งขัน หรือประธานกรรมการตัดสินกิจกรรมตอบปัญหาธรรมะเท่านั้นที่ตั้งค่าเฉลยได้']);
        }
        $comp = findCompetition('comp-7');
        $level = ($role === 'judge' && $judge)
            ? trim((string)($judge['level'] ?? ''))
            : trim((string)($body['level'] ?? ''));
        if (!$comp || !in_array($level, $comp['levels'], true)) {
            jsonResponse(400, ['ok' => false, 'error' => 'ระดับชั้นของกิจกรรมตอบปัญหาธรรมะไม่ถูกต้อง']);
        }
        $metaKey = 'comp-7__' . $level;
        if (!empty($db['evalMeta'][$metaKey]['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถแก้ไขกระดาษคำตอบและเฉลยได้']);
        }
        $normalizedConfig = normalizePhpDharmaQuizConfig([
            'questionCount' => $body['questionCount'] ?? 50,
            'pointsPerQuestion' => $body['pointsPerQuestion'] ?? null,
            'choiceStyle' => $body['choiceStyle'] ?? 'thai',
            'answerKey' => $body['answerKey'] ?? [],
            'updatedAt' => gmdate('c'),
            'updatedBy' => (string)($_SESSION['auth']['displayName'] ?? ''),
        ]);
        $maxTotal = round($normalizedConfig['questionCount'] * $normalizedConfig['pointsPerQuestion'], 2);
        if ($maxTotal > 100.0) {
            jsonResponse(400, [
                'ok' => false,
                'error' => 'คะแนนเต็มรวม (' . $normalizedConfig['questionCount'] . ' × ' . $normalizedConfig['pointsPerQuestion'] . ' = ' . number_format($maxTotal, 2) . ') ต้องไม่เกิน 100 คะแนน',
            ]);
        }
        if (!isset($db['dharmaQuizConfigs']) || !is_array($db['dharmaQuizConfigs'])) {
            $db['dharmaQuizConfigs'] = [];
        }
        if (!isset($db['dharmaQuizSheets']) || !is_array($db['dharmaQuizSheets'])) {
            $db['dharmaQuizSheets'] = [];
        }
        $db['dharmaQuizConfigs'][$metaKey] = $normalizedConfig;

        $regradedCount = 0;
        foreach (($db['registrations'] ?? []) as $reg) {
            if (($reg['competitionId'] ?? '') !== 'comp-7' || trim((string)($reg['level'] ?? '')) !== $level) {
                continue;
            }
            $rId = (string)($reg['id'] ?? '');
            if (!empty($db['absentRegs'][$rId]) || empty($db['dharmaQuizSheets'][$rId]) || !is_array($db['dharmaQuizSheets'][$rId])) {
                continue;
            }
            $existingSheet = $db['dharmaQuizSheets'][$rId];
            $regraded = gradePhpDharmaQuizAnswers($normalizedConfig, $existingSheet['answers'] ?? []);
            $db['dharmaQuizSheets'][$rId] = array_merge($existingSheet, [
                'answers' => $regraded['answers'],
                'correctCount' => $regraded['correctCount'],
                'answeredCount' => $regraded['answeredCount'],
                'totalQuestions' => $normalizedConfig['questionCount'],
                'pointsPerQuestion' => $normalizedConfig['pointsPerQuestion'],
                'score' => $regraded['score'],
            ]);
            $graderId = trim((string)($existingSheet['gradedByJudgeId'] ?? '')) ?: 'admin';
            $db['scores'][$rId] = [$graderId => $regraded['score']];
            $db['scoreCriteriaDetails'][$rId] = [$graderId => ['correctAnswers' => $regraded['score']]];
            $regradedCount++;
        }

        persistDbKeepPublicCache($db);
        $keyCount = 0;
        foreach ($normalizedConfig['answerKey'] as $ansItem) {
            if ($ansItem !== '') $keyCount++;
        }
        $msg = $regradedCount > 0
            ? ('บันทึกกระดาษคำตอบ (' . $normalizedConfig['questionCount'] . ' ข้อ • เฉลย ' . $keyCount . ' ข้อ) และตรวจคะแนนใหม่ให้ ' . $regradedCount . ' ทีมเรียบร้อยแล้ว')
            : ('บันทึกกระดาษคำตอบ (' . $normalizedConfig['questionCount'] . ' ข้อ • เฉลย ' . $keyCount . ' ข้อ) เรียบร้อยแล้ว');
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'grade_dharma_quiz_sheet': {
        requireRoles(['admin', 'manager', 'judge']);
        $role = currentRole();
        $judge = null;
        if ($role === 'judge') {
            $jId = (string)($_SESSION['auth']['judgeId'] ?? '');
            foreach (($db['judges'] ?? []) as $jdg) {
                if (($jdg['id'] ?? '') === $jId) {
                    $judge = $jdg;
                    break;
                }
            }
        }
        $isAllowed = ($role === 'admin' || $role === 'manager' || ($role === 'judge' && $judge && ($judge['competitionId'] ?? '') === 'comp-7'));
        if (!$isAllowed) {
            jsonResponse(403, ['ok' => false, 'error' => 'เฉพาะกรรมการกิจกรรมตอบปัญหาธรรมะ ผู้จัดการแข่งขัน หรือผู้ดูแลระบบเท่านั้นที่ตรวจกระดาษคำตอบได้']);
        }
        $regId = trim((string)($body['registrationId'] ?? ''));
        $reg = null;
        foreach (($db['registrations'] ?? []) as $r) {
            if (($r['id'] ?? '') === $regId) {
                $reg = $r;
                break;
            }
        }
        if (!$reg || ($reg['competitionId'] ?? '') !== 'comp-7') {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลทีมผู้เข้าแข่งขันกิจกรรมตอบปัญหาธรรมะ']);
        }
        if ($role === 'judge' && $judge && trim((string)($reg['level'] ?? '')) !== trim((string)($judge['level'] ?? ''))) {
            jsonResponse(403, ['ok' => false, 'error' => 'ท่านไม่ได้รับมอบหมายให้ตรวจระดับชั้นนี้']);
        }
        $metaKey = 'comp-7__' . (string)($reg['level'] ?? '');
        if (!empty($db['evalMeta'][$metaKey]['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถแก้ไขผลตรวจได้']);
        }
        if ($role === 'judge' && $judge) {
            $jcMap = $db['evalMeta'][$metaKey]['judgeConfirmations'] ?? [];
            if (is_array($jcMap) && !empty($jcMap[(string)$judge['id']]['confirmedAt'])) {
                jsonResponse(403, [
                    'ok' => false,
                    'error' => 'ท่านได้ยืนยันการลงคะแนนเรียบร้อยแล้ว หากต้องการแก้ไขกรุณาแจ้งผู้ดูแลระบบหรือผู้จัดการแข่งขันเพื่อปลดล็อก',
                ]);
            }
        }
        if (!empty($db['absentRegs'][$regId])) {
            jsonResponse(400, ['ok' => false, 'error' => 'ทีมนี้ถูกแจ้งไม่เข้าร่วมแข่งขันแล้ว']);
        }
        if ($role === 'judge' && $judge) {
            $jId = (string)$judge['id'];
            if (!empty($db['recusedJudges'][$regId][$jId])) {
                jsonResponse(403, ['ok' => false, 'error' => 'ท่านถูกจำกัดสิทธิ์ในการตรวจทีมนี้']);
            }
            $chkRec = $db['checkIns'][$regId] ?? null;
            $isCheckedIn = is_array($chkRec) && (!empty($chkRec['checkedIn']) || ($chkRec['status'] ?? '') === 'checked_in');
            if (!$isCheckedIn) {
                jsonResponse(400, ['ok' => false, 'error' => 'นักเรียน / โรงเรียน ยังไม่ได้ลงทะเบียน กรุณาลงทะเบียนกับเจ้าหน้าที่']);
            }
        }
        $cfg = $db['dharmaQuizConfigs'][$metaKey] ?? null;
        $keyFilled = 0;
        if (is_array($cfg) && is_array($cfg['answerKey'] ?? null)) {
            foreach ($cfg['answerKey'] as $ansItem) {
                if (trim((string)$ansItem) !== '') $keyFilled++;
            }
        }
        if (!$cfg || $keyFilled === 0) {
            jsonResponse(400, ['ok' => false, 'error' => 'ยังไม่ได้ตั้งค่ากระดาษคำตอบและเฉลยสำหรับระดับชั้นนี้ กรุณาตั้งค่าเฉลยก่อนหรือใช้การกรอกคะแนนปกติ']);
        }
        $graded = gradePhpDharmaQuizAnswers($cfg, $body['answers'] ?? []);
        if ($graded['answeredCount'] === 0) {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณาคีย์คำตอบอย่างน้อย 1 ข้อก่อนตรวจและบันทึกคะแนน']);
        }
        $confirmOverwrite = !empty($body['confirmOverwrite']);
        $preventDuplicateSameGrader = !empty($body['preventDuplicateSameGrader']);
        $actor = resolvePhpDharmaActor($_SESSION['auth'], $judge);
        if (!$confirmOverwrite) {
            $schName = 'ทีมนี้';
            foreach (($db['schools'] ?? []) as $s) {
                if (($s['id'] ?? '') === ($reg['schoolId'] ?? '')) {
                    $schName = (string)($s['name'] ?? 'ทีมนี้');
                    break;
                }
            }
            $liveClaims = loadPhpDharmaClaims();
            $activeClaim = $liveClaims[$regId] ?? null;
            if (is_array($activeClaim) && ($activeClaim['actorId'] ?? '') !== $actor['actorId']) {
                jsonResponse(409, [
                    'ok' => false,
                    'conflict' => true,
                    'conflictType' => 'in_progress',
                    'registrationId' => $regId,
                    'claim' => $activeClaim,
                    'error' => 'ไม่สามารถบันทึกทับได้: ขณะนี้ "' . ($activeClaim['judgeName'] ?? 'กรรมการท่านอื่น') . '" กำลังตรวจ "' . $schName . '" อยู่',
                    'state' => buildClientPayload($db, $_SESSION['auth']),
                ]);
            }
            $existing = findPhpExistingDharmaGrader($db, $regId);
            if (!empty($existing['hasGraded']) && ((($existing['actorId'] ?? '') !== '' && ($existing['actorId'] ?? '') !== $actor['actorId']) || $preventDuplicateSameGrader)) {
                $scoreText = $existing['score'] !== null ? number_format((float)$existing['score'], 2, '.', '') : '-';
                jsonResponse(409, [
                    'ok' => false,
                    'conflict' => true,
                    'conflictType' => 'already_graded',
                    'registrationId' => $regId,
                    'existingGraderName' => $existing['graderName'],
                    'existingScore' => $existing['score'],
                    'existingMethod' => $existing['method'],
                    'existingGradedAt' => $existing['gradedAt'],
                    'error' => '"' . $schName . '" ถูกตรวจและบันทึกคะแนนแล้วโดย "' . $existing['graderName'] . '" (' . $scoreText . ' คะแนน) ต้องการบันทึกทับหรือไม่?',
                    'state' => buildClientPayload($db, $_SESSION['auth']),
                ]);
            }
        }
        $levelJudges = [];
        $validLevelJudgeIds = [];
        $chairmanId = '';
        foreach (($db['judges'] ?? []) as $j) {
            if (($j['competitionId'] ?? '') === 'comp-7' && trim((string)($j['level'] ?? '')) === trim((string)($reg['level'] ?? ''))) {
                $levelJudges[] = $j;
                $validLevelJudgeIds[(string)$j['id']] = true;
                if ($chairmanId === '' && isChairmanJudgePosition((string)($j['position'] ?? ''))) {
                    $chairmanId = (string)$j['id'];
                }
            }
        }
        $reqGraderId = trim((string)($body['graderJudgeId'] ?? ''));
        if ($role === 'judge' && $judge) {
            $graderId = (string)$judge['id'];
            $graderName = (string)($judge['name'] ?? '');
        } else {
            if ($reqGraderId !== '' && isset($validLevelJudgeIds[$reqGraderId])) {
                $graderId = $reqGraderId;
            } elseif ($chairmanId !== '') {
                $graderId = $chairmanId;
            } elseif (count($levelJudges) > 0) {
                $graderId = (string)$levelJudges[0]['id'];
            } else {
                $graderId = 'admin';
            }
            $graderName = trim((string)($_SESSION['auth']['displayName'] ?? '')) ?: ($role === 'manager' ? 'ผู้จัดการแข่งขัน' : 'ผู้ดูแลระบบ');
        }
        $sheetRecord = [
            'answers' => $graded['answers'],
            'correctCount' => $graded['correctCount'],
            'answeredCount' => $graded['answeredCount'],
            'totalQuestions' => (int)$cfg['questionCount'],
            'pointsPerQuestion' => (float)$cfg['pointsPerQuestion'],
            'score' => $graded['score'],
            'gradedByJudgeId' => $graderId,
            'gradedByActorId' => $actor['actorId'],
            'gradedByName' => $graderName,
            'gradedAt' => gmdate('c'),
        ];
        if (!isset($db['dharmaQuizSheets']) || !is_array($db['dharmaQuizSheets'])) {
            $db['dharmaQuizSheets'] = [];
        }
        $db['dharmaQuizSheets'][$regId] = $sheetRecord;
        $db['scores'][$regId] = [$graderId => $graded['score']];
        $db['scoreCriteriaDetails'][$regId] = [$graderId => ['correctAnswers' => $graded['score']]];
        $prevMeta = is_array($db['evalMeta'][$metaKey] ?? null) ? $db['evalMeta'][$metaKey] : [];
        $db['evalMeta'][$metaKey] = array_merge($prevMeta, [
            'status' => !empty($prevMeta['approved']) ? 'completed' : 'judging',
            'approved' => !empty($prevMeta['approved']),
        ]);
        persistDbKeepPublicCache($db);
        deletePhpDharmaClaimsByRegIds([$regId]);
        jsonResponse(200, [
            'ok' => true,
            'message' => 'ตรวจกระดาษคำตอบเรียบร้อย: ตอบถูก ' . $graded['correctCount'] . '/' . (int)$cfg['questionCount'] . ' ข้อ (' . $graded['score'] . ' คะแนน)',
            'sheet' => $sheetRecord,
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'claim_dharma_quiz_team': {
        requireRoles(['admin', 'manager', 'judge']);
        $role = currentRole();
        $judge = null;
        if ($role === 'judge') {
            $jId = (string)($_SESSION['auth']['judgeId'] ?? '');
            foreach (($db['judges'] ?? []) as $jdg) {
                if (($jdg['id'] ?? '') === $jId) {
                    $judge = $jdg;
                    break;
                }
            }
        }
        $isAllowed = ($role === 'admin' || $role === 'manager' || ($role === 'judge' && $judge && ($judge['competitionId'] ?? '') === 'comp-7'));
        if (!$isAllowed) {
            jsonResponse(403, ['ok' => false, 'error' => 'เฉพาะกรรมการตอบปัญหาธรรมะ ผู้จัดการแข่งขัน หรือผู้ดูแลระบบเท่านั้น']);
        }
        $regId = trim((string)($body['registrationId'] ?? ''));
        $reg = null;
        foreach (($db['registrations'] ?? []) as $r) {
            if (($r['id'] ?? '') === $regId) {
                $reg = $r;
                break;
            }
        }
        if (!$reg || ($reg['competitionId'] ?? '') !== 'comp-7') {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลทีมผู้เข้าแข่งขันกิจกรรมตอบปัญหาธรรมะ']);
        }
        if ($role === 'judge' && $judge && trim((string)($reg['level'] ?? '')) !== trim((string)($judge['level'] ?? ''))) {
            jsonResponse(403, ['ok' => false, 'error' => 'ท่านไม่ได้รับมอบหมายให้ตรวจระดับชั้นนี้']);
        }
        $metaKey = 'comp-7__' . (string)($reg['level'] ?? '');
        if (!empty($db['evalMeta'][$metaKey]['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว']);
        }
        if (!empty($db['absentRegs'][$regId])) {
            jsonResponse(400, ['ok' => false, 'error' => 'ทีมนี้ถูกแจ้งไม่เข้าร่วมแข่งขันแล้ว']);
        }
        if ($role === 'judge' && $judge) {
            $jId = (string)$judge['id'];
            if (!empty($db['recusedJudges'][$regId][$jId])) {
                jsonResponse(403, ['ok' => false, 'error' => 'ท่านถูกจำกัดสิทธิ์ในการตรวจทีมนี้']);
            }
            $chkRec = $db['checkIns'][$regId] ?? null;
            $isCheckedIn = is_array($chkRec) && (!empty($chkRec['checkedIn']) || ($chkRec['status'] ?? '') === 'checked_in');
            if (!$isCheckedIn) {
                jsonResponse(400, ['ok' => false, 'error' => 'นักเรียน / โรงเรียน ยังไม่ได้ลงทะเบียน กรุณาลงทะเบียนกับเจ้าหน้าที่']);
            }
        }

        $actor = resolvePhpDharmaActor($_SESSION['auth'], $judge);
        $forceTakeover = !empty($body['forceTakeover']);
        $modeRaw = (string)($body['mode'] ?? 'sheet');
        $mode = ($modeRaw === 'scan') ? 'scan' : (($modeRaw === 'manual') ? 'manual' : 'sheet');
        $schName = 'ทีมนี้';
        foreach (($db['schools'] ?? []) as $s) {
            if (($s['id'] ?? '') === ($reg['schoolId'] ?? '')) {
                $schName = (string)($s['name'] ?? 'ทีมนี้');
                break;
            }
        }

        $outcome = withLockedPhpDharmaClaims(function (&$claims, &$shouldSave) use ($regId, $actor, $forceTakeover, $mode) {
            $existingClaim = $claims[$regId] ?? null;
            if (is_array($existingClaim) && ($existingClaim['actorId'] ?? '') !== $actor['actorId'] && !$forceTakeover) {
                return ['conflict' => true, 'claim' => $existingClaim, 'claims' => $claims];
            }
            $nowMs = (int)round(microtime(true) * 1000);
            $nowIso = gmdate('c');
            $nextClaim = [
                'registrationId' => $regId,
                'actorId' => $actor['actorId'],
                'judgeId' => $actor['judgeId'],
                'judgeName' => $actor['judgeName'],
                'mode' => $mode,
                'claimedAt' => (is_array($existingClaim) && ($existingClaim['actorId'] ?? '') === $actor['actorId']) ? (string)($existingClaim['claimedAt'] ?? $nowIso) : $nowIso,
                'updatedAt' => $nowIso,
                'expiresAt' => $nowMs + getPhpDharmaClaimsTtlMs(),
            ];
            $claims[$regId] = $nextClaim;
            $shouldSave = true;
            return ['conflict' => false, 'claim' => $nextClaim, 'claims' => $claims];
        });

        $asObj = static function ($v) {
            return (is_array($v) && count($v) === 0) ? new stdClass() : $v;
        };
        if (!empty($outcome['conflict'])) {
            $c = $outcome['claim'];
            jsonResponse(409, [
                'ok' => false,
                'conflict' => true,
                'conflictType' => 'in_progress',
                'registrationId' => $regId,
                'claim' => $c,
                'error' => 'ขณะนี้ "' . ($c['judgeName'] ?? 'กรรมการท่านอื่น') . '" กำลังตรวจ "' . $schName . '" อยู่',
                'dharmaQuizClaims' => $asObj($outcome['claims']),
            ]);
        }
        jsonResponse(200, [
            'ok' => true,
            'claim' => $outcome['claim'],
            'dharmaQuizClaims' => $asObj($outcome['claims']),
        ]);
    }

    case 'release_dharma_quiz_team': {
        requireRoles(['admin', 'manager', 'judge']);
        $role = currentRole();
        $judge = null;
        if ($role === 'judge') {
            $jId = (string)($_SESSION['auth']['judgeId'] ?? '');
            foreach (($db['judges'] ?? []) as $jdg) {
                if (($jdg['id'] ?? '') === $jId) {
                    $judge = $jdg;
                    break;
                }
            }
        }
        $isAllowed = ($role === 'admin' || $role === 'manager' || ($role === 'judge' && $judge && ($judge['competitionId'] ?? '') === 'comp-7'));
        if (!$isAllowed) {
            jsonResponse(403, ['ok' => false, 'error' => 'ไม่มีสิทธิ์ดำเนินการ']);
        }
        $actor = resolvePhpDharmaActor($_SESSION['auth'], $judge);
        $releaseAllMine = !empty($body['releaseAllMine']);
        $ids = [];
        if (is_array($body['registrationIds'] ?? null)) {
            foreach ($body['registrationIds'] as $x) {
                $s = trim((string)$x);
                if ($s !== '') $ids[] = $s;
            }
        } elseif (!empty($body['registrationId'])) {
            $s = trim((string)$body['registrationId']);
            if ($s !== '') $ids[] = $s;
        }
        $claimsAfter = withLockedPhpDharmaClaims(function (&$claims, &$shouldSave) use ($actor, $releaseAllMine, $ids) {
            if ($releaseAllMine) {
                foreach ($claims as $rid => $c) {
                    if (($c['actorId'] ?? '') === $actor['actorId']) {
                        unset($claims[$rid]);
                        $shouldSave = true;
                    }
                }
            } else {
                foreach ($ids as $rid) {
                    if (isset($claims[$rid]) && ($claims[$rid]['actorId'] ?? '') === $actor['actorId']) {
                        unset($claims[$rid]);
                        $shouldSave = true;
                    }
                }
            }
            return $claims;
        });
        $asObj = static function ($v) {
            return (is_array($v) && count($v) === 0) ? new stdClass() : $v;
        };
        jsonResponse(200, ['ok' => true, 'dharmaQuizClaims' => $asObj($claimsAfter)]);
    }

    case 'toggle_judge_recuse': {
        jsonResponse(403, [
            'ok' => false,
            'error' => 'ระบบจำกัดสิทธิ์การลงคะแนนทีมโรงเรียนของตนเองอัตโนมัติ (ยกเว้นกิจกรรมตอบปัญหาธรรมะ) ไม่สามารถปรับเปลี่ยนสถานะด้วยตนเองได้',
        ]);
    }

    case 'toggle_judge_complete': {
        requireRoles(['judge']);
        $judgeId = (string)($_SESSION['auth']['judgeId'] ?? '');
        $judge = null;
        foreach ($db['judges'] as $jdg) {
            if (($jdg['id'] ?? '') === $judgeId) {
                $judge = $jdg;
                break;
            }
        }
        if (!$judge) {
            jsonResponse(403, ['ok' => false, 'error' => 'ไม่พบข้อมูลกรรมการ']);
        }
        $pos = (string)($judge['position'] ?? '');
        $isChairman = (strpos($pos, 'ประธาน') !== false && strpos($pos, 'รองประธาน') === false);
        if (!$isChairman) {
            jsonResponse(403, ['ok' => false, 'error' => 'เฉพาะประธานกรรมการตัดสินเท่านั้นที่แจ้งการตัดสินเสร็จสมบูรณ์ได้']);
        }
        $reqCompId = isset($body['competitionId']) && is_string($body['competitionId']) && trim($body['competitionId']) !== ''
            ? trim($body['competitionId'])
            : (string)($judge['competitionId'] ?? '');
        if (!isSameJudgePanelCompetition((string)($judge['competitionId'] ?? ''), $reqCompId)) {
            jsonResponse(403, ['ok' => false, 'error' => 'ไม่มีสิทธิ์แจ้งผลการตัดสินในรายการแข่งขันนี้']);
        }
        $targetCompId = $reqCompId;
        $metaKey = $targetCompId . '__' . ($judge['level'] ?? '');
        $prevMeta = is_array($db['evalMeta'][$metaKey] ?? null) ? $db['evalMeta'][$metaKey] : [];
        if (!empty($prevMeta['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันรายการนี้แล้ว']);
        }
        $completed = !empty($body['completed']);
        if ($completed) {
            $tieCheck = computePhpTop5Ties($db, $targetCompId, (string)($judge['level'] ?? ''));
            if ((int)($tieCheck['totalRegs'] ?? 0) === 0) {
                jsonResponse(400, [
                    'ok' => false,
                    'error' => 'ยังไม่มีผู้เข้าแข่งขันในรายการและระดับชั้นนี้',
                ]);
            }
            if ((int)($tieCheck['pendingCount'] ?? 0) > 0) {
                jsonResponse(400, [
                    'ok' => false,
                    'error' => 'ยังมีทีมที่ยังไม่ได้บันทึกคะแนนจำนวน ' . (int)$tieCheck['pendingCount'] . ' ทีม กรุณาบันทึกคะแนนหรือแจ้งไม่เข้าร่วมแข่งขันให้ครบทุกโรงเรียนก่อนแจ้งเสร็จสมบูรณ์',
                ]);
            }
            if ((int)($tieCheck['missingFinalCount'] ?? 0) > 0) {
                $limitUsed = (int)($tieCheck['finalistLimit'] ?? 10);
                jsonResponse(400, [
                    'ok' => false,
                    'error' => 'ยังมีทีมผู้เข้ารอบตัดสิน (1–' . $limitUsed . ') ที่ยังไม่ได้บันทึกคะแนนรอบตัดสินจำนวน ' . (int)$tieCheck['missingFinalCount'] . ' ทีม กรุณาบันทึกคะแนนรอบตัดสินให้ครบก่อนแจ้งเสร็จสมบูรณ์',
                ]);
            }
            if ($tieCheck['hasTop5Tie']) {
                jsonResponse(400, [
                    'ok' => false,
                    'error' => 'พบคะแนนลำดับที่ 1–5 เท่ากัน (' . $tieCheck['summaryText'] . ') กรุณาจัดลำดับ 1–5 โดยคะแนนไม่เท่ากัน และระบุหมายเหตุการตัดสินในทีมที่คะแนนเท่ากันก่อนแจ้งเสร็จสมบูรณ์',
                ]);
            }
            $db['evalMeta'][$metaKey] = array_merge($prevMeta, [
                'status' => !empty($prevMeta['status']) ? $prevMeta['status'] : 'judging',
                'approved' => false,
                'judgeCompleted' => true,
                'judgeCompletedAt' => gmdate('c'),
                'judgeCompletedBy' => (string)($judge['name'] ?? ''),
            ]);
            $msg = 'แจ้งผู้ดูแลระบบว่าการตัดสินเสร็จสมบูรณ์ทุกโรงเรียนเรียบร้อยแล้ว';
        } else {
            $nextMeta = array_merge($prevMeta, [
                'status' => !empty($prevMeta['status']) ? $prevMeta['status'] : 'judging',
                'approved' => false,
                'judgeCompleted' => false,
            ]);
            unset($nextMeta['judgeCompletedAt'], $nextMeta['judgeCompletedBy']);
            $db['evalMeta'][$metaKey] = $nextMeta;
            $msg = 'ยกเลิกการแจ้งเสร็จสมบูรณ์เรียบร้อยแล้ว';
        }
        persistDbKeepPublicCache($db);
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'confirm_judge_scores': {
        requireRoles(['judge']);
        $judgeId = (string)($_SESSION['auth']['judgeId'] ?? '');
        $judge = null;
        foreach ($db['judges'] as $jdg) {
            if (($jdg['id'] ?? '') === $judgeId) {
                $judge = $jdg;
                break;
            }
        }
        if (!$judge) {
            jsonResponse(403, ['ok' => false, 'error' => 'ไม่พบข้อมูลกรรมการ']);
        }
        $reqCompId = isset($body['competitionId']) && is_string($body['competitionId']) && trim($body['competitionId']) !== ''
            ? trim($body['competitionId'])
            : (string)$judge['competitionId'];
        if (!isSameJudgePanelCompetition((string)$judge['competitionId'], $reqCompId)) {
            jsonResponse(403, ['ok' => false, 'error' => 'ไม่มีสิทธิ์ยืนยันคะแนนในรายการแข่งขันนี้']);
        }
        $targetCompId = $reqCompId;
        $level = (string)$judge['level'];
        $normLevel = trim($level);
        $metaKey = $targetCompId . '__' . $level;
        if (!empty($db['evalMeta'][$metaKey]['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว']);
        }

        $isTwoRound = isTwoRoundCompetition($targetCompId);
        $isDharmaQuiz = ($targetCompId === 'comp-7');
        $finalistLimit = $isTwoRound ? getPhpFinalistLimit($db, $targetCompId, $level) : 10;

        $levelRegs = [];
        $activeRegs = [];
        foreach (($db['registrations'] ?? []) as $r) {
            if (($r['competitionId'] ?? '') !== $targetCompId || trim((string)($r['level'] ?? '')) !== $normLevel) {
                continue;
            }
            $levelRegs[] = $r;
            $rId = (string)$r['id'];
            if (!empty($db['absentRegs'][$rId])) continue;
            if (!empty($db['recusedJudges'][$rId][$judgeId])) continue;
            if (isPhpJudgeOwnSchoolRestricted($judge, $r)) continue;
            $activeRegs[] = $r;
        }

        $expectedCount = count($activeRegs);
        $scoredCount = 0;
        $finalExpectedCount = 0;
        $finalScoredCount = 0;

        if ($isDharmaQuiz) {
            foreach ($activeRegs as $r) {
                $scMap = $db['scores'][(string)$r['id']] ?? [];
                if (is_array($scMap)) {
                    foreach ($scMap as $v) {
                        if (is_numeric($v)) {
                            $scoredCount++;
                            break;
                        }
                    }
                }
            }
        } elseif ($isTwoRound) {
            $anyFinalStarted = false;
            foreach ($levelRegs as $r) {
                $fMap = $db['roundScores'][(string)$r['id']]['final'] ?? [];
                if (is_array($fMap) && count($fMap) > 0) {
                    $anyFinalStarted = true;
                    break;
                }
            }
            $qualAvgRows = [];
            foreach ($activeRegs as $idx => $r) {
                $rId = (string)$r['id'];
                $rs = $db['roundScores'][$rId] ?? null;
                $hasRS = is_array($rs) && (isset($rs['qualifying']) || isset($rs['final']));
                $qVal = ($hasRS && isset($rs['qualifying'][$judgeId]))
                    ? $rs['qualifying'][$judgeId]
                    : (!$hasRS ? ($db['scores'][$rId][$judgeId] ?? null) : null);
                if (is_numeric($qVal)) {
                    $scoredCount++;
                }
                if ($anyFinalStarted) {
                    $qMap = ($hasRS && is_array($rs['qualifying'] ?? null)) ? $rs['qualifying'] : ($db['scores'][$rId] ?? []);
                    $excluded = buildPhpExcludedJudgesForReg($db, $r);
                    $vals = [];
                    if (is_array($qMap)) {
                        foreach ($qMap as $jid => $val) {
                            if (empty($excluded[$jid]) && is_numeric($val)) $vals[] = (float)$val;
                        }
                    }
                    if (count($vals) > 0) {
                        $qualAvgRows[] = ['regId' => $rId, 'avg' => array_sum($vals) / count($vals), 'idx' => $idx];
                    }
                }
            }
            if ($anyFinalStarted) {
                usort($qualAvgRows, static function ($a, $b) {
                    if ($b['avg'] != $a['avg']) return $b['avg'] <=> $a['avg'];
                    return $a['idx'] <=> $b['idx'];
                });
                $finalistIds = array_slice(array_column($qualAvgRows, 'regId'), 0, $finalistLimit);
                $finalExpectedCount = count($finalistIds);
                foreach ($finalistIds as $fid) {
                    $fVal = $db['roundScores'][$fid]['final'][$judgeId] ?? null;
                    if (is_numeric($fVal)) $finalScoredCount++;
                }
            }
        } else {
            foreach ($activeRegs as $r) {
                $val = $db['scores'][(string)$r['id']][$judgeId] ?? null;
                if (is_numeric($val)) $scoredCount++;
            }
        }

        if ($expectedCount === 0) {
            jsonResponse(400, ['ok' => false, 'error' => 'ยังไม่มีทีมผู้เข้าแข่งขันที่ต้องลงคะแนนในรายการและระดับชั้นนี้']);
        }
        if ($scoredCount < $expectedCount) {
            $left = $expectedCount - $scoredCount;
            jsonResponse(400, ['ok' => false, 'error' => 'ท่านยังลงคะแนนไม่ครบ เหลืออีก ' . $left . ' ทีม (' . $scoredCount . '/' . $expectedCount . ' ทีม) กรุณาลงคะแนนให้ครบก่อนยืนยัน']);
        }
        if ($finalExpectedCount > 0 && $finalScoredCount < $finalExpectedCount) {
            $fLeft = $finalExpectedCount - $finalScoredCount;
            jsonResponse(400, ['ok' => false, 'error' => 'ท่านยังลงคะแนนรอบตัดสินไม่ครบ เหลืออีก ' . $fLeft . ' ทีม (' . $finalScoredCount . '/' . $finalExpectedCount . ' ทีม) กรุณาลงคะแนนให้ครบก่อนยืนยัน']);
        }

        $prevMeta = is_array($db['evalMeta'][$metaKey] ?? null) ? $db['evalMeta'][$metaKey] : [];
        $prevConfs = is_array($prevMeta['judgeConfirmations'] ?? null) ? $prevMeta['judgeConfirmations'] : [];
        $confEntry = [
            'confirmedAt' => gmdate('c'),
            'confirmedBy' => (string)($judge['name'] ?? ''),
            'scoredCount' => $scoredCount,
            'expectedCount' => $expectedCount,
        ];
        if ($finalExpectedCount > 0) {
            $confEntry['finalScoredCount'] = $finalScoredCount;
            $confEntry['finalExpectedCount'] = $finalExpectedCount;
        }
        $prevConfs[$judgeId] = $confEntry;
        $db['evalMeta'][$metaKey] = array_merge($prevMeta, [
            'status' => !empty($prevMeta['status']) ? $prevMeta['status'] : 'judging',
            'approved' => !empty($prevMeta['approved']),
            'judgeConfirmations' => $prevConfs,
        ]);
        persistDbKeepPublicCache($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => 'ยืนยันการลงคะแนนเรียบร้อยแล้ว ระบบล็อกคะแนนของท่านไว้แล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'unlock_judge_confirmation': {
        requireRoles(['admin', 'manager']);
        $competitionId = trim((string)($body['competitionId'] ?? ''));
        $level = trim((string)($body['level'] ?? ''));
        $judgeId = trim((string)($body['judgeId'] ?? ''));
        if ($competitionId === '' || $level === '' || $judgeId === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'ข้อมูลสำหรับปลดล็อกไม่ครบถ้วน']);
        }
        $metaKey = $competitionId . '__' . $level;
        $prevMeta = is_array($db['evalMeta'][$metaKey] ?? null) ? $db['evalMeta'][$metaKey] : [];
        if (!empty($prevMeta['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว กรุณายกเลิกการอนุมัติก่อนปลดล็อกกรรมการ']);
        }
        $prevConfs = is_array($prevMeta['judgeConfirmations'] ?? null) ? $prevMeta['judgeConfirmations'] : [];
        if (!isset($prevConfs[$judgeId])) {
            jsonResponse(200, ['ok' => true, 'message' => 'กรรมการท่านนี้ไม่ได้อยู่ในสถานะล็อก', 'state' => buildClientPayload($db, $_SESSION['auth'])]);
        }
        unset($prevConfs[$judgeId]);
        $prevMeta['judgeConfirmations'] = $prevConfs;
        $db['evalMeta'][$metaKey] = $prevMeta;
        persistDbKeepPublicCache($db);
        $jdgName = 'กรรมการ';
        foreach (($db['judges'] ?? []) as $jRow) {
            if ((string)($jRow['id'] ?? '') === $judgeId) {
                $jdgName = (string)($jRow['name'] ?? 'กรรมการ');
                break;
            }
        }
        jsonResponse(200, [
            'ok' => true,
            'message' => 'ปลดล็อกการลงคะแนนของ ' . $jdgName . ' เรียบร้อยแล้ว สามารถแก้ไขและยืนยันใหม่ได้',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_tie_note': {
        requireRoles(['judge', 'admin', 'manager']);
        $role = currentRole();
        $regId = trim((string)($body['registrationId'] ?? ''));
        $reg = null;
        foreach ($db['registrations'] as $r) {
            if (($r['id'] ?? '') === $regId) {
                $reg = $r;
                break;
            }
        }
        if (!$reg) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลทีมผู้เข้าแข่งขัน']);
        }
        if ($role === 'judge') {
            $judgeId = (string)($_SESSION['auth']['judgeId'] ?? '');
            $judge = null;
            foreach ($db['judges'] as $jdg) {
                if (($jdg['id'] ?? '') === $judgeId) {
                    $judge = $jdg;
                    break;
                }
            }
            if (!$judge || !isChairmanJudgePosition((string)($judge['position'] ?? ''))) {
                jsonResponse(403, ['ok' => false, 'error' => 'เฉพาะประธานกรรมการตัดสินเท่านั้นที่บันทึกหมายเหตุการตัดสินได้']);
            }
            if (!isSameJudgePanelCompetition((string)($judge['competitionId'] ?? ''), (string)($reg['competitionId'] ?? '')) || ($reg['level'] ?? '') !== ($judge['level'] ?? '')) {
                jsonResponse(403, ['ok' => false, 'error' => 'ไม่มีสิทธิ์บันทึกหมายเหตุในรายการนี้']);
            }
        }
        $metaKey = ($reg['competitionId'] ?? '') . '__' . ($reg['level'] ?? '');
        if (!empty($db['evalMeta'][$metaKey]['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถแก้ไขหมายเหตุได้']);
        }
        $rawNote = trim((string)($body['note'] ?? ''));
        $note = function_exists('mb_substr') ? mb_substr($rawNote, 0, 500, 'UTF-8') : substr($rawNote, 0, 500);
        if (!isset($db['tieBreakNotes']) || !is_array($db['tieBreakNotes'])) {
            $db['tieBreakNotes'] = [];
        }
        if ($note !== '') {
            $db['tieBreakNotes'][$regId] = $note;
            $msg = 'บันทึกหมายเหตุการตัดสินเรียบร้อยแล้ว';
        } else {
            unset($db['tieBreakNotes'][$regId]);
            $msg = 'ลบหมายเหตุการตัดสินเรียบร้อยแล้ว';
        }
        persistDbKeepPublicCache($db);
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'manager_request_approval': {
        requireRoles(['manager', 'admin']);
        $compId = trim((string)($body['competitionId'] ?? ''));
        $level = trim((string)($body['level'] ?? ''));
        $comp = findCompetition($compId);
        if (!$comp || !in_array($level, $comp['levels'], true)) {
            jsonResponse(400, ['ok' => false, 'error' => 'รายการแข่งขันหรือระดับชั้นไม่ถูกต้อง']);
        }
        $metaKey = $compId . '__' . $level;
        $prevMeta = is_array($db['evalMeta'][$metaKey] ?? null) ? $db['evalMeta'][$metaKey] : [];
        if (!empty($prevMeta['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันรายการนี้แล้ว']);
        }
        $completed = !empty($body['completed']);
        $role = currentRole();
        $displayName = (string)($_SESSION['auth']['displayName'] ?? '');
        $submitterLabel = $role === 'manager'
            ? (($displayName !== '' ? $displayName : 'ผู้จัดการแข่งขัน') . ' (ผู้จัดการแข่งขัน)')
            : ($displayName !== '' ? $displayName : 'ผู้ดูแลระบบ');

        if ($completed) {
            $tieCheck = computePhpTop5Ties($db, $compId, $level);
            if ($tieCheck['hasTop5Tie']) {
                jsonResponse(400, [
                    'ok' => false,
                    'error' => 'พบคะแนนลำดับที่ 1–5 เท่ากัน (' . $tieCheck['summaryText'] . ') กรุณาแจ้งประธานกรรมการตัดสินจัดลำดับ 1–5 โดยคะแนนไม่เท่ากัน และระบุหมายเหตุการตัดสินในทีมที่คะแนนเท่ากันก่อนแจ้งอนุมัติ',
                ]);
            }
            $db['evalMeta'][$metaKey] = array_merge($prevMeta, [
                'status' => !empty($prevMeta['status']) ? $prevMeta['status'] : 'judging',
                'approved' => false,
                'judgeCompleted' => true,
                'judgeCompletedAt' => gmdate('c'),
                'judgeCompletedBy' => $submitterLabel,
            ]);
            $msg = 'แจ้งอนุมัติประกาศผลคะแนนไปยังผู้ดูแลระบบเรียบร้อยแล้ว';
        } else {
            $nextMeta = array_merge($prevMeta, [
                'status' => !empty($prevMeta['status']) ? $prevMeta['status'] : 'judging',
                'approved' => false,
                'judgeCompleted' => false,
            ]);
            unset($nextMeta['judgeCompletedAt'], $nextMeta['judgeCompletedBy']);
            $db['evalMeta'][$metaKey] = $nextMeta;
            $msg = 'ยกเลิกการแจ้งขออนุมัติประกาศผลคะแนนเรียบร้อยแล้ว';
        }
        persistDbKeepPublicCache($db);
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'set_finalist_limit': {
        requireRoles(['admin', 'manager', 'judge']);
        $role = currentRole();
        $compId = trim((string)($body['competitionId'] ?? ''));
        $level = trim((string)($body['level'] ?? ''));

        if ($role === 'judge') {
            $judgeId = (string)($_SESSION['auth']['judgeId'] ?? '');
            $judge = null;
            foreach ($db['judges'] as $jdg) {
                if (($jdg['id'] ?? '') === $judgeId) {
                    $judge = $jdg;
                    break;
                }
            }
            if (!$judge) {
                jsonResponse(403, ['ok' => false, 'error' => 'ไม่พบข้อมูลกรรมการตัดสิน']);
            }
            $requestedComp = $compId !== '' ? $compId : (string)($judge['competitionId'] ?? '');
            if (!isSameJudgePanelCompetition((string)($judge['competitionId'] ?? ''), $requestedComp)) {
                jsonResponse(403, ['ok' => false, 'error' => 'ไม่มีสิทธิ์กำหนดจำนวนทีมเข้ารอบตัดสินในรายการนี้']);
            }
            $compId = $requestedComp;
            $level = trim((string)($judge['level'] ?? ''));
        }

        $comp = findCompetition($compId);
        if (!$comp || ($compId !== 'comp-3' && $compId !== 'comp-4')) {
            jsonResponse(400, [
                'ok' => false,
                'error' => 'การกำหนดจำนวนทีมเข้ารอบตัดสินรองรับเฉพาะการแข่งขันร้องเพลงไทยลูกทุ่งส่งเสริมคุณธรรมเท่านั้น',
            ]);
        }
        if (!in_array($level, $comp['levels'], true)) {
            jsonResponse(400, ['ok' => false, 'error' => 'ระดับชั้นไม่ถูกต้อง']);
        }

        $rawLimit = isset($body['finalistLimit']) ? (int)$body['finalistLimit'] : 0;
        if ($rawLimit !== 5 && $rawLimit !== 7 && $rawLimit !== 10) {
            jsonResponse(400, [
                'ok' => false,
                'error' => 'กรุณาเลือกจำนวนทีมเข้ารอบตัดสินเป็น 5 ทีม, 7 ทีม หรือ 10 ทีมเท่านั้น',
            ]);
        }

        $metaKey = $compId . '__' . $level;
        $prevMeta = is_array($db['evalMeta'][$metaKey] ?? null) ? $db['evalMeta'][$metaKey] : [];
        if (!empty($prevMeta['approved'])) {
            jsonResponse(403, [
                'ok' => false,
                'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถปรับจำนวนทีมเข้ารอบตัดสินได้',
            ]);
        }

        $db['evalMeta'][$metaKey] = array_merge($prevMeta, [
            'status' => !empty($prevMeta['status']) ? $prevMeta['status'] : 'pending',
            'approved' => !empty($prevMeta['approved']),
            'finalistLimit' => $rawLimit,
        ]);
        persistDbKeepPublicCache($db);
        jsonResponse(200, [
            'ok' => true,
            'finalistLimit' => $rawLimit,
            'message' => 'กำหนดจำนวนผู้ผ่านเข้ารอบคัดเลือกเข้าสู่รอบตัดสินเป็น ' . $rawLimit . ' ทีมเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'toggle_absent': {
        requireRoles(['judge']);
        $judgeId = (string)($_SESSION['auth']['judgeId'] ?? '');
        $judge = null;
        foreach ($db['judges'] as $jdg) {
            if (($jdg['id'] ?? '') === $judgeId) {
                $judge = $jdg;
                break;
            }
        }
        if (!$judge) {
            jsonResponse(403, ['ok' => false, 'error' => 'ไม่พบข้อมูลกรรมการ']);
        }
        $regId = trim((string)($body['registrationId'] ?? ''));
        $reg = null;
        foreach ($db['registrations'] as $r) {
            if (($r['id'] ?? '') === $regId) {
                $reg = $r;
                break;
            }
        }
        if (!$reg || !isSameJudgePanelCompetition((string)($judge['competitionId'] ?? ''), (string)($reg['competitionId'] ?? '')) || ($reg['level'] ?? '') !== ($judge['level'] ?? '')) {
            jsonResponse(403, ['ok' => false, 'error' => 'ท่านไม่มีสิทธิ์ปรับสถานะผู้เข้าแข่งขันรายการนี้']);
        }
        $metaKey = ($reg['competitionId'] ?? '') . '__' . ($judge['level'] ?? '');
        if (!empty($db['evalMeta'][$metaKey]['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถปรับสถานะไม่เข้าร่วมได้']);
        }
        $absent = !empty($body['absent']);
        if ($absent) {
            $db['absentRegs'][$regId] = true;
            unset(
                $db['scores'][$regId],
                $db['scoreCriteriaDetails'][$regId],
                $db['roundScores'][$regId],
                $db['roundScoreCriteriaDetails'][$regId],
                $db['checkIns'][$regId],
                $db['trophyCheckIns'][$regId],
                $db['tieBreakNotes'][$regId],
                $db['dharmaQuizSheets'][$regId]
            );
            removeRegFromPhpCompetitionOrders($db, $regId);
            deletePhpDharmaClaimsByRegIds([$regId]);
            $msg = 'บันทึกสถานะไม่เข้าร่วมแข่งขันเรียบร้อยแล้ว';
        } else {
            unset($db['absentRegs'][$regId]);
            $msg = 'ยกเลิกสถานะไม่เข้าร่วมแข่งขันเรียบร้อยแล้ว';
        }
        persistDbKeepPublicCache($db);
        jsonResponse(200, ['ok' => true, 'message' => $msg, 'state' => buildClientPayload($db, $_SESSION['auth'])]);
    }

    case 'draw_competition_order': {
        requireRoles(['judge']);
        $judgeId = (string)($_SESSION['auth']['judgeId'] ?? '');
        $judge = null;
        foreach ($db['judges'] as $jdg) {
            if (($jdg['id'] ?? '') === $judgeId) {
                $judge = $jdg;
                break;
            }
        }
        if (!$judge) {
            jsonResponse(403, ['ok' => false, 'error' => 'ไม่พบข้อมูลกรรมการ']);
        }
        if (!isChairmanJudgePosition((string)($judge['position'] ?? ''))) {
            jsonResponse(403, [
                'ok' => false,
                'error' => 'สงวนสิทธิ์เฉพาะ "ประธานกรรมการตัดสิน" เท่านั้นในการกดสุ่มลำดับทีมแข่งขันต่อหน้าผู้เข้าแข่งขัน',
            ]);
        }
        $reqCompId = isset($body['competitionId']) && is_string($body['competitionId']) && trim($body['competitionId']) !== ''
            ? trim($body['competitionId'])
            : (string)($judge['competitionId'] ?? '');
        if (!isSameJudgePanelCompetition((string)($judge['competitionId'] ?? ''), $reqCompId)) {
            jsonResponse(403, [
                'ok' => false,
                'error' => 'ไม่มีสิทธิ์สุ่มลำดับทีมแข่งขันในรายการนี้',
            ]);
        }
        $compId = $reqCompId;
        $level = (string)($judge['level'] ?? '');
        $levelTrim = trim($level);
        if (!isDrawEligibleCompetition($compId)) {
            jsonResponse(403, [
                'ok' => false,
                'error' => 'กิจกรรมนี้ไม่เปิดใช้งานการจับสลากสุ่มลำดับทีมแข่งขัน',
            ]);
        }

        $metaKey = $compId . '__' . $level;
        $metaAlt = $compId . '__' . $levelTrim;
        $meta = $db['evalMeta'][$metaKey] ?? ($db['evalMeta'][$metaAlt] ?? []);
        if (!empty($meta['approved'])) {
            jsonResponse(403, ['ok' => false, 'error' => 'ผู้ดูแลระบบอนุมัติผลการแข่งขันแล้ว ไม่สามารถสุ่มลำดับใหม่ได้']);
        }
        if (!empty($meta['judgeCompleted'])) {
            jsonResponse(403, [
                'ok' => false,
                'error' => 'แจ้งผลการตัดสินเสร็จสมบูรณ์แล้ว หากต้องการสุ่มลำดับใหม่กรุณายกเลิกการแจ้งเสร็จสมบูรณ์ก่อน',
            ]);
        }

        $isTwoRound = ($compId === 'comp-3' || $compId === 'comp-4');
        $reqRound = ($isTwoRound && ($body['round'] ?? '') === 'final') ? 'final' : 'qualifying';
        $orderKey = ($isTwoRound && $reqRound === 'final')
            ? ($compId . '__' . $levelTrim . '__final')
            : ($compId . '__' . $levelTrim);

        $mode = (($body['mode'] ?? 'draw') === 'clear') ? 'clear' : 'draw';
        if (!isset($db['competitionOrders']) || !is_array($db['competitionOrders'])) {
            $db['competitionOrders'] = [];
        }
        if ($mode === 'clear') {
            unset($db['competitionOrders'][$orderKey]);
            persistDbKeepPublicCache($db);
            jsonResponse(200, [
                'ok' => true,
                'orderKey' => $orderKey,
                'message' => 'ล้างผลการจับสลากลำดับทีมแข่งขันเรียบร้อยแล้ว',
                'state' => buildClientPayload($db, $_SESSION['auth']),
            ]);
        }

        $onlyCheckedIn = !empty($body['onlyCheckedIn']);
        $candidateRegs = [];
        foreach (($db['registrations'] ?? []) as $r) {
            $rId = (string)($r['id'] ?? '');
            if (
                $rId !== ''
                && ($r['competitionId'] ?? '') === $compId
                && trim((string)($r['level'] ?? '')) === $levelTrim
                && empty($db['absentRegs'][$rId])
            ) {
                $candidateRegs[] = $r;
            }
        }

        if ($isTwoRound && $reqRound === 'final') {
            $finalistLimit = getPhpFinalistLimit($db, $compId, $levelTrim);
            $qualRankLookup = computePhpQualifyingRankLookup($db, $compId, $level);
            $candidateRegs = array_values(array_filter($candidateRegs, static function ($r) use ($qualRankLookup, $finalistLimit) {
                $rid = (string)($r['id'] ?? '');
                return isset($qualRankLookup[$rid]) && $qualRankLookup[$rid] <= $finalistLimit;
            }));
            if (count($candidateRegs) === 0) {
                jsonResponse(400, [
                    'ok' => false,
                    'error' => 'ยังไม่มีทีมผู้เข้ารอบตัดสิน (อันดับ 1–' . $finalistLimit . ' จากรอบคัดเลือก) สำหรับจับสลากสุ่มลำดับรอบตัดสิน',
                ]);
            }
        }

        if ($onlyCheckedIn) {
            $candidateRegs = array_values(array_filter($candidateRegs, static function ($r) use ($db) {
                $rid = (string)($r['id'] ?? '');
                return !empty($db['checkIns'][$rid]['checkedIn']);
            }));
            if (count($candidateRegs) === 0) {
                jsonResponse(400, [
                    'ok' => false,
                    'error' => 'ยังไม่มีทีมที่ลงทะเบียนรายงานตัวเข้าร่วมแข่งขันในระดับชั้นนี้',
                ]);
            }
        }

        if (count($candidateRegs) === 0) {
            jsonResponse(400, [
                'ok' => false,
                'error' => 'ไม่พบทีมผู้เข้าแข่งขันสำหรับจับสลากสุ่มลำดับในระดับชั้นนี้',
            ]);
        }

        $shuffledIds = array_map(static function ($r) {
            return (string)$r['id'];
        }, $candidateRegs);
        for ($i = count($shuffledIds) - 1; $i > 0; $i--) {
            $j = random_int(0, $i);
            $tmp = $shuffledIds[$i];
            $shuffledIds[$i] = $shuffledIds[$j];
            $shuffledIds[$j] = $tmp;
        }

        $prevRecord = is_array($db['competitionOrders'][$orderKey] ?? null) ? $db['competitionOrders'][$orderKey] : [];
        $nextDrawCount = (int)($prevRecord['drawCount'] ?? 0) + 1;
        $nextRecord = [
            'order' => $shuffledIds,
            'drawnAt' => gmdate('c'),
            'drawnByJudgeId' => (string)$judge['id'],
            'drawnByName' => (string)($judge['name'] ?? ''),
            'drawCount' => $nextDrawCount,
            'round' => $reqRound,
            'onlyCheckedIn' => $onlyCheckedIn,
        ];
        $db['competitionOrders'][$orderKey] = $nextRecord;
        persistDbKeepPublicCache($db);

        jsonResponse(200, [
            'ok' => true,
            'orderKey' => $orderKey,
            'drawRecord' => $nextRecord,
            'message' => 'ประธานกรรมการตัดสินจับสลากสุ่มลำดับทีมแข่งขันเรียบร้อยแล้ว (' . count($shuffledIds) . ' ทีม • ครั้งที่ ' . $nextDrawCount . ')',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'toggle_approval': {
        requireRoles(['admin']);
        $metaKey = trim((string)($body['metaKey'] ?? ''));
        $approved = !empty($body['approved']);
        if ($metaKey === '' || strpos($metaKey, '__') === false) {
            jsonResponse(400, ['ok' => false, 'error' => 'ไม่พบรายการแข่งขันที่ต้องการอนุมัติ']);
        }
        if ($approved) {
            $parts = explode('__', $metaKey, 2);
            $tieCheck = computePhpTop5Ties($db, $parts[0], $parts[1] ?? '');
            if ($tieCheck['hasTop5Tie']) {
                jsonResponse(400, [
                    'ok' => false,
                    'error' => 'พบคะแนนลำดับที่ 1–5 เท่ากัน (' . $tieCheck['summaryText'] . ') กรุณาแจ้งประธานกรรมการตัดสินจัดลำดับ 1–5 โดยคะแนนไม่เท่ากันก่อนอนุมัติประกาศผล',
                ]);
            }
        }
        $prevMeta = is_array($db['evalMeta'][$metaKey] ?? null) ? $db['evalMeta'][$metaKey] : [];
        if ($approved) {
            $wasAlreadyApproved = !empty($prevMeta['approved']);
            $db['evalMeta'][$metaKey] = array_merge($prevMeta, [
                'status' => 'completed',
                'approved' => true,
                'approvedAt' => ($wasAlreadyApproved && !empty($prevMeta['approvedAt'])) ? (string)$prevMeta['approvedAt'] : date('c'),
                'approvedBy' => ($wasAlreadyApproved && !empty($prevMeta['approvedBy'])) ? (string)$prevMeta['approvedBy'] : ((string)($_SESSION['auth']['displayName'] ?? 'ผู้ดูแลระบบ')),
            ]);
        } else {
            $nextMeta = array_merge($prevMeta, [
                'status' => 'judging',
                'approved' => false,
            ]);
            unset($nextMeta['approvedAt'], $nextMeta['approvedBy']);
            $db['evalMeta'][$metaKey] = $nextMeta;
        }
        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => $approved ? 'อนุมัติผลการแข่งขันเรียบร้อยแล้ว' : 'ยกเลิกการอนุมัติผลการแข่งขันเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'restore_backup': {
        requireRoles(['admin']);
        $rawBackup = is_array($body['backup'] ?? null) ? $body['backup'] : $body;
        if (!is_array($rawBackup)) {
            jsonResponse(400, ['ok' => false, 'error' => 'รูปแบบไฟล์สำรองข้อมูล JSON ไม่ถูกต้อง']);
        }
        $hasCore = isset($rawBackup['schools']) && is_array($rawBackup['schools'])
            || isset($rawBackup['registrations']) && is_array($rawBackup['registrations'])
            || isset($rawBackup['schedules']) && is_array($rawBackup['schedules']);
        if (!$hasCore) {
            jsonResponse(400, ['ok' => false, 'error' => 'ไฟล์ JSON นี้ไม่ใช่ไฟล์สำรองข้อมูลของระบบการแข่งขัน']);
        }

        if (is_array($rawBackup['embeddedUploads'] ?? null)) {
            foreach ($rawBackup['embeddedUploads'] as $k => $v) {
                if (is_string($k) && is_string($v)) {
                    restorePhpEmbeddedUploadEntry($k, $v);
                }
            }
        }

        $defaults = getDbDefaults();
        $fallbackHash = password_hash('1234', PASSWORD_DEFAULT);
        $isPhpPassHash = static function ($h): bool {
            return is_string($h) && strlen($h) > 10 && $h[0] === '$';
        };

        $prevSchoolHashes = [];
        foreach (($db['schools'] ?? []) as $s) {
            if (!empty($s['id']) && !empty($s['passwordHash'])) $prevSchoolHashes[(string)$s['id']] = (string)$s['passwordHash'];
        }
        $prevJudgeHashes = [];
        $prevJudgePinHashes = [];
        $prevJudgeQrTokens = [];
        foreach (($db['judges'] ?? []) as $j) {
            if (!empty($j['id']) && !empty($j['passwordHash'])) $prevJudgeHashes[(string)$j['id']] = (string)$j['passwordHash'];
            if (!empty($j['id']) && !empty($j['pinHash'])) $prevJudgePinHashes[(string)$j['id']] = (string)$j['pinHash'];
            if (!empty($j['id']) && !empty($j['qrToken'])) $prevJudgeQrTokens[(string)$j['id']] = (string)$j['qrToken'];
        }
        $prevManagerHashes = [];
        foreach (($db['managers'] ?? []) as $m) {
            if (!empty($m['id']) && !empty($m['passwordHash'])) $prevManagerHashes[(string)$m['id']] = (string)$m['passwordHash'];
        }
        $prevRegistrarHashes = [];
        foreach (($db['registrars'] ?? []) as $r) {
            if (!empty($r['id']) && !empty($r['passwordHash'])) $prevRegistrarHashes[(string)$r['id']] = (string)$r['passwordHash'];
        }
        $prevJudgeActivity = [];
        foreach (($db['judges'] ?? []) as $j) {
            if (!empty($j['id'])) {
                $prevJudgeActivity[(string)$j['id']] = [
                    'lastLoginAt' => (string)($j['lastLoginAt'] ?? ''),
                    'lastLoginMethod' => (string)($j['lastLoginMethod'] ?? ''),
                    'loginCount' => (int)($j['loginCount'] ?? 0),
                    'lastSeenAt' => (string)($j['lastSeenAt'] ?? ''),
                ];
            }
        }

        $hashes = is_array($rawBackup['accountHashes'] ?? null) ? $rawBackup['accountHashes'] : [];
        $schoolHashMap = is_array($hashes['schools'] ?? null) ? $hashes['schools'] : [];
        $judgeHashMap = is_array($hashes['judges'] ?? null) ? $hashes['judges'] : [];
        $judgePinMap = is_array($hashes['judgePins'] ?? null) ? $hashes['judgePins'] : [];
        $judgeQrMap = is_array($hashes['judgeQrTokens'] ?? null) ? $hashes['judgeQrTokens'] : [];
        $managerHashMap = is_array($hashes['managers'] ?? null) ? $hashes['managers'] : [];
        $registrarHashMap = is_array($hashes['registrars'] ?? null) ? $hashes['registrars'] : [];

        $nextSchools = $db['schools'];
        if (is_array($rawBackup['schools'] ?? null)) {
            $nextSchools = [];
            foreach ($rawBackup['schools'] as $s) {
                if (!is_array($s)) continue;
                $id = trim((string)($s['id'] ?? ''));
                $code = trim((string)($s['schoolCode'] ?? ''));
                if ($id === '' || $code === '') continue;
                $cand = $schoolHashMap[$id] ?? ($s['passwordHash'] ?? null);
                $passHash = $isPhpPassHash($cand) ? $cand : ($prevSchoolHashes[$id] ?? $fallbackHash);
                $nextSchools[] = [
                    'id' => $id,
                    'schoolCode' => $code,
                    'passwordHash' => $passHash,
                    'name' => trim((string)($s['name'] ?? '')),
                    'director' => trim((string)($s['director'] ?? '')),
                    'phone' => trim((string)($s['phone'] ?? '')),
                    'subdistrict' => trim((string)($s['subdistrict'] ?? '')),
                    'district' => trim((string)($s['district'] ?? '')),
                    'province' => trim((string)($s['province'] ?? '')),
                    'postalCode' => trim((string)($s['postalCode'] ?? '')),
                ];
            }
        }

        $nextJudges = $db['judges'];
        if (is_array($rawBackup['judges'] ?? null)) {
            $nextJudges = [];
            foreach ($rawBackup['judges'] as $j) {
                if (!is_array($j)) continue;
                $id = trim((string)($j['id'] ?? ''));
                $uname = trim((string)($j['username'] ?? ''));
                if ($id === '' || $uname === '') continue;
                $cand = $judgeHashMap[$id] ?? ($j['passwordHash'] ?? null);
                $passHash = $isPhpPassHash($cand) ? $cand : ($prevJudgeHashes[$id] ?? $fallbackHash);
                $candPin = $judgePinMap[$id] ?? ($j['pinHash'] ?? null);
                $pinHash = $isPhpPassHash($candPin) ? $candPin : ($prevJudgePinHashes[$id] ?? $fallbackHash);
                $candQr = trim((string)($judgeQrMap[$id] ?? ($j['qrToken'] ?? '')));
                $qrToken = preg_match('/^[A-Za-z0-9_-]{12,128}$/', $candQr)
                    ? $candQr
                    : ($prevJudgeQrTokens[$id] ?? generateJudgeQrToken());
                $rawRestoredPhone = trim((string)($j['phone'] ?? ''));
                $restoredPhone = function_exists('mb_substr') ? mb_substr($rawRestoredPhone, 0, 30, 'UTF-8') : substr($rawRestoredPhone, 0, 30);
                $prevAct = $prevJudgeActivity[$id] ?? ['lastLoginAt' => '', 'lastLoginMethod' => '', 'loginCount' => 0, 'lastSeenAt' => ''];
                $backupLoginAt = trim((string)($j['lastLoginAt'] ?? ''));
                $prevLoginAt = trim((string)($prevAct['lastLoginAt'] ?? ''));
                $backupTs = $backupLoginAt !== '' ? @strtotime($backupLoginAt) : false;
                $prevTs = $prevLoginAt !== '' ? @strtotime($prevLoginAt) : false;
                $mergedLoginAt = '';
                $mergedLoginMethod = '';
                if ($prevTs !== false && ($backupTs === false || $prevTs >= $backupTs)) {
                    $mergedLoginAt = $prevLoginAt;
                    $mergedLoginMethod = (string)($prevAct['lastLoginMethod'] ?? '');
                } elseif ($backupTs !== false || $backupLoginAt !== '') {
                    $mergedLoginAt = $backupLoginAt;
                    $candMethod = trim((string)($j['lastLoginMethod'] ?? ''));
                    $mergedLoginMethod = ($candMethod === 'qr' || $candMethod === 'password')
                        ? $candMethod
                        : (string)($prevAct['lastLoginMethod'] ?? '');
                } elseif ($prevLoginAt !== '') {
                    $mergedLoginAt = $prevLoginAt;
                    $mergedLoginMethod = (string)($prevAct['lastLoginMethod'] ?? '');
                }
                $mergedLoginCount = max(max(0, (int)($j['loginCount'] ?? 0)), max(0, (int)($prevAct['loginCount'] ?? 0)));
                $backupSeenAt = trim((string)($j['lastSeenAt'] ?? ''));
                $prevSeenAt = trim((string)($prevAct['lastSeenAt'] ?? ''));
                $backupSeenTs = $backupSeenAt !== '' ? @strtotime($backupSeenAt) : false;
                $prevSeenTs = $prevSeenAt !== '' ? @strtotime($prevSeenAt) : false;
                $mergedSeenAt = ($prevSeenTs !== false && ($backupSeenTs === false || $prevSeenTs >= $backupSeenTs))
                    ? $prevSeenAt
                    : ($backupSeenAt !== '' ? $backupSeenAt : $prevSeenAt);
                $judgeRecord = [
                    'id' => $id,
                    'username' => $uname,
                    'passwordHash' => $passHash,
                    'name' => trim((string)($j['name'] ?? '')),
                    'phone' => $restoredPhone,
                    'position' => trim((string)($j['position'] ?? 'กรรมการตัดสิน')),
                    'competitionId' => trim((string)($j['competitionId'] ?? 'comp-1')),
                    'level' => trim((string)($j['level'] ?? '')),
                    'photoUrl' => normalizeRestoredPhpImageUrl($j['photoUrl'] ?? '', 'judges', 'jdg'),
                    'schoolId' => trim((string)($j['schoolId'] ?? '')),
                    'qrToken' => $qrToken,
                    'pinHash' => $pinHash,
                ];
                if ($mergedLoginAt !== '') $judgeRecord['lastLoginAt'] = $mergedLoginAt;
                if ($mergedLoginMethod !== '') $judgeRecord['lastLoginMethod'] = $mergedLoginMethod;
                if ($mergedLoginCount > 0) $judgeRecord['loginCount'] = $mergedLoginCount;
                if ($mergedSeenAt !== '') {
                    $judgeRecord['lastSeenAt'] = $mergedSeenAt;
                    $mergedSeenTs = @strtotime($mergedSeenAt);
                    if ($mergedSeenTs !== false && (time() - $mergedSeenTs) <= 300) {
                        touchPhpJudgePresence($id, $mergedSeenTs);
                    }
                }
                $nextJudges[] = $judgeRecord;
            }
        }

        $nextManagers = $db['managers'] ?? [];
        if (is_array($rawBackup['managers'] ?? null)) {
            $nextManagers = [];
            foreach ($rawBackup['managers'] as $m) {
                if (!is_array($m)) continue;
                $id = trim((string)($m['id'] ?? ''));
                $uname = trim((string)($m['username'] ?? ''));
                if ($id === '' || $uname === '') continue;
                $cand = $managerHashMap[$id] ?? ($m['passwordHash'] ?? null);
                $passHash = $isPhpPassHash($cand) ? $cand : ($prevManagerHashes[$id] ?? $fallbackHash);
                $nextManagers[] = [
                    'id' => $id,
                    'username' => $uname,
                    'passwordHash' => $passHash,
                    'name' => trim((string)($m['name'] ?? '')),
                    'phone' => trim((string)($m['phone'] ?? '')),
                ];
            }
        }

        $nextRegistrars = $db['registrars'] ?? [];
        if (is_array($rawBackup['registrars'] ?? null)) {
            $nextRegistrars = [];
            foreach ($rawBackup['registrars'] as $r) {
                if (!is_array($r)) continue;
                $id = trim((string)($r['id'] ?? ''));
                $uname = trim((string)($r['username'] ?? ''));
                if ($id === '' || $uname === '') continue;
                $cand = $registrarHashMap[$id] ?? ($r['passwordHash'] ?? null);
                $passHash = $isPhpPassHash($cand) ? $cand : ($prevRegistrarHashes[$id] ?? $fallbackHash);
                $nextRegistrars[] = [
                    'id' => $id,
                    'username' => $uname,
                    'passwordHash' => $passHash,
                    'name' => trim((string)($r['name'] ?? '')),
                    'phone' => trim((string)($r['phone'] ?? '')),
                ];
            }
        }

        $nextRegs = $db['registrations'];
        if (is_array($rawBackup['registrations'] ?? null)) {
            $nextRegs = [];
            foreach ($rawBackup['registrations'] as $r) {
                if (!is_array($r)) continue;
                $id = trim((string)($r['id'] ?? ''));
                $schId = trim((string)($r['schoolId'] ?? ''));
                if ($id === '' || $schId === '') continue;
                $students = [];
                foreach (($r['students'] ?? []) as $st) {
                    if (!is_array($st)) continue;
                    $sName = trim((string)($st['name'] ?? ''));
                    if ($sName === '') continue;
                    $students[] = [
                        'name' => $sName,
                        'photoUrl' => normalizeRestoredPhpImageUrl($st['photoUrl'] ?? '', 'students', 'stu'),
                    ];
                }
                $coaches = [];
                foreach (($r['coaches'] ?? []) as $co) {
                    if (is_string($co)) {
                        $cName = trim($co);
                        if ($cName !== '') $coaches[] = ['name' => $cName, 'photoUrl' => ''];
                    } elseif (is_array($co)) {
                        $cName = trim((string)($co['name'] ?? ''));
                        if ($cName !== '') {
                            $coaches[] = [
                                'name' => $cName,
                                'photoUrl' => normalizeRestoredPhpImageUrl($co['photoUrl'] ?? '', 'coaches', 'coach'),
                            ];
                        }
                    }
                }
                $nextRegs[] = [
                    'id' => $id,
                    'schoolId' => $schId,
                    'competitionId' => trim((string)($r['competitionId'] ?? '')),
                    'level' => trim((string)($r['level'] ?? '')),
                    'students' => $students,
                    'coaches' => $coaches,
                    'qualifyingSong' => trim((string)($r['qualifyingSong'] ?? '')),
                    'finalSong' => trim((string)($r['finalSong'] ?? '')),
                ];
            }
        }

        $rawBg = is_array($rawBackup['backgrounds'] ?? null) ? $rawBackup['backgrounds'] : [];
        $nextBackgrounds = [
            'bannerBgUrl' => normalizeRestoredPhpImageUrl($rawBg['bannerBgUrl'] ?? '', 'backgrounds', 'bg'),
            'cardLogoUrl' => normalizeRestoredPhpImageUrl($rawBg['cardLogoUrl'] ?? '', 'backgrounds', 'bg'),
            'studentCardBgUrl' => normalizeRestoredPhpImageUrl($rawBg['studentCardBgUrl'] ?? '', 'backgrounds', 'bg'),
            'coachCardBgUrl' => normalizeRestoredPhpImageUrl($rawBg['coachCardBgUrl'] ?? '', 'backgrounds', 'bg'),
            'judgeCardBgUrl' => normalizeRestoredPhpImageUrl($rawBg['judgeCardBgUrl'] ?? '', 'backgrounds', 'bg'),
            'organizerCardBgUrl' => normalizeRestoredPhpImageUrl($rawBg['organizerCardBgUrl'] ?? '', 'backgrounds', 'bg'),
            'certBgUrl' => normalizeRestoredPhpImageUrl($rawBg['certBgUrl'] ?? '', 'backgrounds', 'bg'),
        ];

        $rawDocs = is_array($rawBackup['documents'] ?? null) ? $rawBackup['documents'] : [];
        $nextDocuments = getDefaultDocuments();
        foreach (DOCUMENT_KEYS as $docKey) {
            $item = is_array($rawDocs[$docKey] ?? null) ? $rawDocs[$docKey] : [];
            $restoredVisible = array_key_exists('visible', $item) ? (bool)$item['visible'] : true;
            $nextDocuments[$docKey]['visible'] = $restoredVisible;
            $rawFileUrl = ltrim(trim((string)($item['fileUrl'] ?? '')), '/');
            if (preg_match('/^uploads\/documents\/[a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp|pdf)$/i', $rawFileUrl)) {
                $nextDocuments[$docKey] = [
                    'key' => $docKey,
                    'title' => $nextDocuments[$docKey]['title'],
                    'fileUrl' => $rawFileUrl,
                    'fileName' => sanitizePhpDownloadFilename((string)($item['fileName'] ?? ''), $nextDocuments[$docKey]['title'], strtolower(pathinfo($rawFileUrl, PATHINFO_EXTENSION))),
                    'mimeType' => trim((string)($item['mimeType'] ?? '')),
                    'fileSize' => max(0, (int)($item['fileSize'] ?? 0)),
                    'updatedAt' => trim((string)($item['updatedAt'] ?? '')),
                    'visible' => $restoredVisible,
                ];
            }
        }

        $nextAnnouncementBoard = mergeAnnouncementBoard($db['announcementBoard'] ?? null);
        if (isset($rawBackup['announcementBoard']) && is_array($rawBackup['announcementBoard'])) {
            $rawAnnInput = $rawBackup['announcementBoard'];
            if (isset($rawAnnInput['items']) && is_array($rawAnnInput['items'])) {
                foreach ($rawAnnInput['items'] as &$rawAnnItem) {
                    if (
                        is_array($rawAnnItem)
                        && (($rawAnnItem['mediaType'] ?? 'image') === 'image')
                        && preg_match('/^data:image\/(png|jpeg|jpg|gif|webp);base64,/i', trim((string)($rawAnnItem['mediaUrl'] ?? '')))
                    ) {
                        $savedAnn = saveValidatedImageDataUrl((string)$rawAnnItem['mediaUrl'], 'ann', 'announcements');
                        if ($savedAnn !== '') {
                            $rawAnnItem['mediaUrl'] = $savedAnn;
                        }
                    }
                }
                unset($rawAnnItem);
            }
            $nextAnnouncementBoard = mergeAnnouncementBoard($rawAnnInput);
        }

        $asAssoc = static function ($v, array $fallback = []): array {
            return is_array($v) ? $v : $fallback;
        };

        $db = hydrateDbShape([
            'adminCredentials' => $db['adminCredentials'],
            'registrationOpen' => isset($rawBackup['registrationOpen']) ? (bool)$rawBackup['registrationOpen'] : (bool)($db['registrationOpen'] ?? true),
            'newsTicker' => isset($rawBackup['newsTicker']) ? mergeNewsTicker($rawBackup['newsTicker']) : ($db['newsTicker'] ?? getDefaultNewsTicker()),
            'announcementBoard' => $nextAnnouncementBoard,
            'eventConfig' => isset($rawBackup['eventConfig']) ? mergeEventConfig($rawBackup['eventConfig']) : ($db['eventConfig'] ?? getDefaultEventConfig()),
            'certNumberConfig' => isset($rawBackup['certNumberConfig']) ? mergeCertNumberConfig($rawBackup['certNumberConfig']) : ($db['certNumberConfig'] ?? getDefaultCertNumberConfig()),
            'menuPermissions' => array_merge($defaults['menuPermissions'], $asAssoc($rawBackup['menuPermissions'] ?? [])),
            'backgrounds' => $nextBackgrounds,
            'documents' => $nextDocuments,
            'schools' => $nextSchools,
            'judges' => $nextJudges,
            'managers' => $nextManagers,
            'registrars' => $nextRegistrars,
            'organizingCommittee' => (isset($rawBackup['organizingCommittee']) && is_array($rawBackup['organizingCommittee']))
                ? array_values(array_filter(array_map(static function ($m) use ($normalizeRestoredImg) {
                    if (!is_array($m)) {
                        return null;
                    }
                    $mName = trim((string)($m['name'] ?? ''));
                    if ($mName === '') {
                        return null;
                    }
                    $pos = trim((string)($m['position'] ?? 'กรรมการจัดงาน'));
                    return [
                        'id' => trim((string)($m['id'] ?? '')) !== '' ? trim((string)$m['id']) : ('org-' . time() . '-' . bin2hex(random_bytes(2))),
                        'name' => $mName,
                        'position' => $pos !== '' ? $pos : 'กรรมการจัดงาน',
                        'duty' => trim((string)($m['duty'] ?? '')),
                        'organization' => trim((string)($m['organization'] ?? '')),
                        'phone' => trim((string)($m['phone'] ?? '')),
                        'photoUrl' => $normalizeRestoredImg((string)($m['photoUrl'] ?? ''), 'org', 'judges'),
                        'createdAt' => (string)($m['createdAt'] ?? date('c')),
                    ];
                }, $rawBackup['organizingCommittee'])))
                : (is_array($db['organizingCommittee'] ?? null) ? $db['organizingCommittee'] : []),
            'schedules' => array_merge($defaults['schedules'], $asAssoc($rawBackup['schedules'] ?? [])),
            'registrations' => $nextRegs,
            'scores' => $asAssoc($rawBackup['scores'] ?? []),
            'scoreCriteriaDetails' => $asAssoc($rawBackup['scoreCriteriaDetails'] ?? []),
            'roundScores' => $asAssoc($rawBackup['roundScores'] ?? []),
            'roundScoreCriteriaDetails' => $asAssoc($rawBackup['roundScoreCriteriaDetails'] ?? []),
            'checkIns' => $asAssoc($rawBackup['checkIns'] ?? []),
            'trophyCheckIns' => mergeTrophyCheckIns($asAssoc($rawBackup['trophyCheckIns'] ?? [])),
            'evalMeta' => $asAssoc($rawBackup['evalMeta'] ?? []),
            'absentRegs' => $asAssoc($rawBackup['absentRegs'] ?? []),
            'recusedJudges' => $asAssoc($rawBackup['recusedJudges'] ?? []),
            'tieBreakNotes' => $asAssoc($rawBackup['tieBreakNotes'] ?? []),
            'dharmaQuizConfigs' => $asAssoc($rawBackup['dharmaQuizConfigs'] ?? []),
            'dharmaQuizSheets' => $asAssoc($rawBackup['dharmaQuizSheets'] ?? []),
            'competitionOrders' => normalizeCompetitionOrdersMap($rawBackup['competitionOrders'] ?? []),
            'visitorStats' => isset($rawBackup['visitorStats'])
                ? mergeVisitorStats($rawBackup['visitorStats'])
                : ($db['visitorStats'] ?? getDefaultVisitorStats()),
            'customCriteriaByComp' => count($asAssoc($rawBackup['customCriteriaByComp'] ?? [])) > 0
                ? array_merge($defaults['customCriteriaByComp'], $asAssoc($rawBackup['customCriteriaByComp'] ?? []))
                : $defaults['customCriteriaByComp'],
            'supportThreads' => isset($rawBackup['supportThreads'])
                ? mergeSupportThreads($rawBackup['supportThreads'])
                : ($db['supportThreads'] ?? []),
        ]);

        persistDbOrFail($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => 'กู้คืนข้อมูลจากไฟล์สำรองสำเร็จ (โรงเรียน ' . count($nextSchools) . ' แห่ง, ทีมสมัคร ' . count($nextRegs) . ' ทีม, กรรมการ ' . count($nextJudges) . ' ท่าน)',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'cleanup_draft_upload': {
        $role = currentRole();
        if ($role === 'guest') {
            jsonResponse(403, ['ok' => false, 'error' => 'กรุณาเข้าสู่ระบบก่อนดำเนินการ']);
        }
        $rawUrls = is_array($body['urls'] ?? null) ? array_slice($body['urls'], 0, 30) : [];
        foreach ($rawUrls as $raw) {
            if (!is_string($raw)) {
                continue;
            }
            $candidate = ltrim(trim($raw), '/');
            if ($candidate === '' || !isSafeLocalUploadPath($candidate)) {
                continue;
            }
            $cat = extractPhpUploadCategoryFromPath($candidate);
            if ($cat === null || !isPhpRoleAllowedForImageCategory($role, $cat)) {
                continue;
            }
            deleteLocalUploadIfUnused($candidate, $db);
        }
        jsonResponse(200, ['ok' => true]);
    }

    case 'cleanup_unused_uploads': {
        requireRoles(['admin']);
        $removedCount = prunePhpOrphanPersonUploads($db, 0, true);
        jsonResponse(200, [
            'ok' => true,
            'removedCount' => $removedCount,
            'message' => $removedCount > 0
                ? 'ล้างไฟล์รูปภาพที่ไม่ได้ใช้งานจำนวน ' . $removedCount . ' ไฟล์เรียบร้อยแล้ว'
                : 'ไม่พบไฟล์รูปภาพค้างที่ไม่ได้ใช้งานในระบบ',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'save_trophy_checkin': {
        requireRoles(['admin', 'manager', 'registrar']);
        $regId = trim((string)($body['registrationId'] ?? ''));
        $status = trim((string)($body['status'] ?? ''));
        if ($regId === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณาระบุรหัสทีม']);
        }
        if (!in_array($status, ['registered', 'received', 'pending'], true)) {
            jsonResponse(400, ['ok' => false, 'error' => 'สถานะการลงทะเบียนเข้ารับโล่ไม่ถูกต้อง']);
        }
        $targetReg = null;
        foreach (($db['registrations'] ?? []) as $r) {
            if ((string)($r['id'] ?? '') === $regId) {
                $targetReg = $r;
                break;
            }
        }
        if ($targetReg === null) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบข้อมูลทีมในระบบ']);
        }
        if (!empty($db['absentRegs'][$regId])) {
            jsonResponse(400, ['ok' => false, 'error' => 'ทีมนี้แจ้งไม่เข้าร่วมแข่งขัน ไม่สามารถลงทะเบียนเข้ารับโล่ได้']);
        }

        if ($status === 'pending') {
            unset($db['trophyCheckIns'][$regId]);
            persistDbKeepPublicCache($db);
            jsonResponse(200, [
                'ok' => true,
                'message' => 'ยกเลิกการลงทะเบียนเข้ารับโล่รางวัลเรียบร้อยแล้ว',
                'state' => buildClientPayload($db, $_SESSION['auth']),
            ]);
        }

        $ranked = getPhpRankedEntryForRegistration($db, $regId);
        if ($ranked === null || (int)$ranked['rankNum'] < 1 || (int)$ranked['rankNum'] > 5) {
            jsonResponse(400, [
                'ok' => false,
                'error' => 'ทีมนี้ยังไม่มีผลคะแนนติดลำดับที่ 1–5 ในกิจกรรมและระดับชั้นนี้ ไม่สามารถลงทะเบียนเข้ารับโล่รางวัลได้',
            ]);
        }

        $cleanText = static function ($rawVal, int $maxLen): string {
            $collapsed = trim((string)preg_replace('/\s+/u', ' ', (string)$rawVal));
            if (function_exists('mb_substr')) {
                return mb_substr($collapsed, 0, $maxLen, 'UTF-8');
            }
            return substr($collapsed, 0, $maxLen);
        };
        $recipientName = $cleanText($body['recipientName'] ?? '', 120);
        $note = $cleanText($body['note'] ?? '', 250);
        $nowIso = gmdate('c');
        $prev = is_array($db['trophyCheckIns'][$regId] ?? null) ? $db['trophyCheckIns'][$regId] : [];
        $updatedBy = (string)($_SESSION['auth']['displayName'] ?? '');

        $db['trophyCheckIns'][$regId] = [
            'status' => $status,
            'checkedIn' => true,
            'checkedInAt' => !empty($prev['checkedInAt']) ? (string)$prev['checkedInAt'] : $nowIso,
            'receivedAt' => $status === 'received' ? (!empty($prev['receivedAt']) ? (string)$prev['receivedAt'] : $nowIso) : '',
            'updatedBy' => $updatedBy,
            'recipientName' => $recipientName !== '' ? $recipientName : (string)($prev['recipientName'] ?? ''),
            'note' => $note !== '' ? $note : (string)($prev['note'] ?? ''),
        ];
        persistDbKeepPublicCache($db);
        jsonResponse(200, [
            'ok' => true,
            'message' => $status === 'received'
                ? 'บันทึกการมอบโล่รางวัลเรียบร้อยแล้ว'
                : 'ลงทะเบียนเข้ารับโล่รางวัลเรียบร้อยแล้ว',
            'state' => buildClientPayload($db, $_SESSION['auth']),
        ]);
    }

    case 'track_visitor': {
        $visitorId = trim((string)($body['visitorId'] ?? ''));
        if (!preg_match('/^[A-Za-z0-9_-]{8,80}$/', $visitorId)) {
            jsonResponse(400, ['ok' => false, 'error' => 'รหัสผู้เยี่ยมชมไม่ถูกต้อง']);
        }
        $countVisit = !empty($body['countVisit']);
        $today = getPhpBangkokDateString();
        $onlineCount = syncPhpVisitorHeartbeat($visitorId);
        if (($_SESSION['auth']['role'] ?? '') === 'judge' && !empty($_SESSION['auth']['judgeId'])) {
            touchPhpJudgePresence((string)$_SESSION['auth']['judgeId']);
        }

        ensureStorageDirs();
        $lockPath = DATA_DIR . DIRECTORY_SEPARATOR . 'visitor_stats.lock';
        $lockFp = @fopen($lockPath, 'c+');
        if ($lockFp) {
            flock($lockFp, LOCK_EX);
        }

        $saveFailed = false;
        $prev = null;
        try {
            $freshDb = loadDb();
            $statsChanged = false;
            $prev = mergeVisitorStats($freshDb['visitorStats'] ?? null);
            if (($prev['todayDate'] ?? '') !== $today) {
                $prev['todayDate'] = $today;
                $prev['todayVisits'] = (int)($prev['dailyCounts'][$today] ?? 0);
                $statsChanged = true;
            }
            if ($countVisit && recordPhpDailyVisitorIfNew($visitorId, $today)) {
                $prev['todayVisits'] = (int)$prev['todayVisits'] + 1;
                $prev['totalVisits'] = max((int)$prev['totalVisits'] + 1, $prev['todayVisits']);
                $prev['dailyCounts'][$today] = $prev['todayVisits'];
                ksort($prev['dailyCounts']);
                if (count($prev['dailyCounts']) > 60) {
                    $prev['dailyCounts'] = array_slice($prev['dailyCounts'], -60, 60, true);
                }
                $prev['updatedAt'] = gmdate('c');
                $statsChanged = true;
            }
            if ($statsChanged) {
                $freshDb['visitorStats'] = $prev;
                if (!saveDb($freshDb)) {
                    $saveFailed = true;
                }
            }
        } finally {
            if ($lockFp) {
                flock($lockFp, LOCK_UN);
                fclose($lockFp);
            }
        }

        if ($saveFailed) {
            jsonResponse(500, ['ok' => false, 'error' => 'ไม่สามารถบันทึกสถิติการเข้าชมลงโฟลเดอร์ data/ ได้']);
        }

        jsonResponse(200, [
            'ok' => true,
            'visitorStats' => [
                'totalVisits' => (int)$prev['totalVisits'],
                'todayVisits' => (int)$prev['todayVisits'],
                'todayDate' => (string)$prev['todayDate'],
                'onlineCount' => $onlineCount,
                'updatedAt' => (string)($prev['updatedAt'] ?? ''),
            ],
        ]);
    }

    case 'support_chat_send': {
        $role = currentRole();
        $nowIso = gmdate('c');
        $rawChatToken = (string)($body['chatToken'] ?? ($_SERVER['HTTP_X_CHAT_TOKEN'] ?? ''));
        $threads = mergeSupportThreads($db['supportThreads'] ?? []);

        if ($role === 'admin') {
            $threadId = trim((string)($body['threadId'] ?? ''));
            $text = phpClipSupportText((string)($body['text'] ?? ''), 600);
            if ($threadId === '') {
                jsonResponse(400, ['ok' => false, 'error' => 'กรุณาเลือกห้องสนทนาที่ต้องการตอบกลับ']);
            }
            if ($text === '') {
                jsonResponse(400, ['ok' => false, 'error' => 'กรุณาพิมพ์ข้อความตอบกลับ']);
            }
            $foundIdx = -1;
            foreach ($threads as $idx => $thr) {
                if (($thr['id'] ?? '') === $threadId) {
                    $foundIdx = $idx;
                    break;
                }
            }
            if ($foundIdx < 0) {
                jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบห้องสนทนานี้']);
            }
            $msg = [
                'id' => 'msg_' . bin2hex(random_bytes(6)),
                'senderRole' => 'admin',
                'senderName' => (string)($db['adminCredentials']['displayName'] ?? 'ผู้ดูแลระบบ'),
                'text' => $text,
                'createdAt' => $nowIso,
            ];
            $threads[$foundIdx]['messages'][] = $msg;
            if (count($threads[$foundIdx]['messages']) > 100) {
                $threads[$foundIdx]['messages'] = array_slice($threads[$foundIdx]['messages'], -100);
            }
            $threads[$foundIdx]['unreadByAdmin'] = 0;
            $threads[$foundIdx]['unreadByUser'] = (int)($threads[$foundIdx]['unreadByUser'] ?? 0) + 1;
            $threads[$foundIdx]['updatedAt'] = $nowIso;

            $db['supportThreads'] = mergeSupportThreads($threads);
            persistDbOrFail($db);
            jsonResponse(200, array_merge(
                ['ok' => true, 'message' => 'ส่งข้อความตอบกลับเรียบร้อยแล้ว'],
                buildPhpSupportChatStateForCaller($db, $_SESSION['auth'], $rawChatToken)
            ));
        }

        $ident = resolvePhpSupportChatIdentity($db, $_SESSION['auth'], $rawChatToken);
        if ($ident['ownerKey'] === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'ไม่พบรหัสห้องสนทนาของผู้ติดต่อ กรุณารีเฟรชหน้าแล้วลองใหม่']);
        }
        $reqKind = (($body['kind'] ?? 'general') === 'password_reset') ? 'password_reset' : 'general';
        $foundIdx = -1;
        foreach ($threads as $idx => $thr) {
            if (($thr['ownerKey'] ?? '') === $ident['ownerKey']) {
                $foundIdx = $idx;
                break;
            }
        }

        if ($reqKind === 'password_reset') {
            $rawTarget = trim((string)($body['targetRole'] ?? ''));
            $validTargets = ['school', 'judge', 'manager', 'registrar'];
            $targetRole = in_array($rawTarget, $validTargets, true) ? $rawTarget : 'school';
            $accountCode = phpClipSupportText((string)($body['accountCode'] ?? ''), 80);
            $requesterName = phpClipSupportText((string)($body['requesterName'] ?? ''), 120);
            $contactPhone = phpClipSupportText((string)($body['contactPhone'] ?? ''), 40);
            $note = phpClipSupportText((string)($body['note'] ?? ''), 300);
            if ($accountCode === '' || $requesterName === '') {
                jsonResponse(400, ['ok' => false, 'error' => 'กรุณาระบุชื่อผู้ใช้/รหัสสถานศึกษา และชื่อผู้ติดต่อให้ครบถ้วน']);
            }
            $roleThMap = [
                'school' => 'โรงเรียน',
                'judge' => 'กรรมการตัดสิน',
                'manager' => 'ผู้จัดการแข่งขัน',
                'registrar' => 'เจ้าหน้าที่ลงทะเบียน',
            ];
            $structuredText = '[คำขอรีเซ็ตรหัสผ่าน • ' . $roleThMap[$targetRole] . '] บัญชี/รหัส: ' . $accountCode . ' | ผู้ติดต่อ: ' . $requesterName
                . ($contactPhone !== '' ? (' | โทร: ' . $contactPhone) : '')
                . ($note !== '' ? (' | รายละเอียดเพิ่มเติม: ' . $note) : '');
            $msg = [
                'id' => 'msg_' . bin2hex(random_bytes(6)),
                'senderRole' => $ident['senderRole'],
                'senderName' => $requesterName,
                'text' => $structuredText,
                'createdAt' => $nowIso,
            ];
            $metaLine = $roleThMap[$targetRole] . ' • ' . $accountCode . ($contactPhone !== '' ? (' • โทร ' . $contactPhone) : '');
            if ($foundIdx < 0) {
                $threads[] = [
                    'id' => 'thr_' . bin2hex(random_bytes(6)),
                    'ownerKey' => $ident['ownerKey'],
                    'senderRole' => $ident['senderRole'],
                    'senderName' => $requesterName,
                    'senderMeta' => $metaLine,
                    'kind' => 'password_reset',
                    'targetRole' => $targetRole,
                    'accountCode' => $accountCode,
                    'contactPhone' => $contactPhone,
                    'unreadByAdmin' => 1,
                    'unreadByUser' => 0,
                    'createdAt' => $nowIso,
                    'updatedAt' => $nowIso,
                    'messages' => [$msg],
                ];
            } else {
                $threads[$foundIdx]['kind'] = 'password_reset';
                $threads[$foundIdx]['targetRole'] = $targetRole;
                $threads[$foundIdx]['accountCode'] = $accountCode;
                if ($contactPhone !== '') {
                    $threads[$foundIdx]['contactPhone'] = $contactPhone;
                }
                $threads[$foundIdx]['senderName'] = $requesterName;
                $threads[$foundIdx]['senderMeta'] = $metaLine;
                $threads[$foundIdx]['messages'][] = $msg;
                $threads[$foundIdx]['unreadByAdmin'] = (int)($threads[$foundIdx]['unreadByAdmin'] ?? 0) + 1;
                $threads[$foundIdx]['unreadByUser'] = 0;
                $threads[$foundIdx]['updatedAt'] = $nowIso;
            }
            $db['supportThreads'] = mergeSupportThreads($threads);
            persistDbOrFail($db);
            jsonResponse(200, array_merge(
                ['ok' => true, 'message' => 'ส่งคำขอรีเซ็ตรหัสผ่านถึงผู้ดูแลระบบเรียบร้อยแล้ว สามารถติดตามคำตอบได้ในกล่องข้อความ'],
                buildPhpSupportChatStateForCaller($db, $_SESSION['auth'], $rawChatToken)
            ));
        }

        $text = phpClipSupportText((string)($body['text'] ?? ''), 600);
        if ($text === '') {
            jsonResponse(400, ['ok' => false, 'error' => 'กรุณาพิมพ์ข้อความก่อนส่ง']);
        }
        $guestNameInput = phpClipSupportText((string)($body['guestName'] ?? ''), 80);
        $guestName = ($ident['senderRole'] === 'guest')
            ? ($guestNameInput !== '' ? $guestNameInput : ($foundIdx >= 0 ? (string)$threads[$foundIdx]['senderName'] : 'ผู้เยี่ยมชม / ผู้ติดต่อ'))
            : $ident['senderName'];
        $contactPhone = ($ident['senderRole'] === 'guest') ? phpClipSupportText((string)($body['contactPhone'] ?? ''), 40) : '';
        $msg = [
            'id' => 'msg_' . bin2hex(random_bytes(6)),
            'senderRole' => $ident['senderRole'],
            'senderName' => $guestName,
            'text' => $text,
            'createdAt' => $nowIso,
        ];
        if ($foundIdx < 0) {
            $threads[] = [
                'id' => 'thr_' . bin2hex(random_bytes(6)),
                'ownerKey' => $ident['ownerKey'],
                'senderRole' => $ident['senderRole'],
                'senderName' => $guestName,
                'senderMeta' => $contactPhone !== '' ? ('โทร ' . $contactPhone) : $ident['senderMeta'],
                'kind' => 'general',
                'targetRole' => '',
                'accountCode' => '',
                'contactPhone' => $contactPhone,
                'unreadByAdmin' => 1,
                'unreadByUser' => 0,
                'createdAt' => $nowIso,
                'updatedAt' => $nowIso,
                'messages' => [$msg],
            ];
        } else {
            if ($ident['senderRole'] === 'guest' && $guestNameInput !== '') {
                $threads[$foundIdx]['senderName'] = $guestNameInput;
            } elseif ($ident['senderRole'] !== 'guest') {
                $threads[$foundIdx]['senderName'] = $ident['senderName'];
                $threads[$foundIdx]['senderMeta'] = $ident['senderMeta'];
            }
            if ($contactPhone !== '') {
                $threads[$foundIdx]['contactPhone'] = $contactPhone;
                $threads[$foundIdx]['senderMeta'] = 'โทร ' . $contactPhone;
            }
            $threads[$foundIdx]['messages'][] = $msg;
            $threads[$foundIdx]['unreadByAdmin'] = (int)($threads[$foundIdx]['unreadByAdmin'] ?? 0) + 1;
            $threads[$foundIdx]['unreadByUser'] = 0;
            $threads[$foundIdx]['updatedAt'] = $nowIso;
        }
        $db['supportThreads'] = mergeSupportThreads($threads);
        persistDbOrFail($db);
        jsonResponse(200, array_merge(
            ['ok' => true, 'message' => 'ส่งข้อความถึงผู้ดูแลระบบเรียบร้อยแล้ว'],
            buildPhpSupportChatStateForCaller($db, $_SESSION['auth'], $rawChatToken)
        ));
    }

    case 'support_chat_read': {
        $role = currentRole();
        $rawChatToken = (string)($body['chatToken'] ?? ($_SERVER['HTTP_X_CHAT_TOKEN'] ?? ''));
        $threads = mergeSupportThreads($db['supportThreads'] ?? []);
        $changed = false;
        if ($role === 'admin') {
            $threadId = trim((string)($body['threadId'] ?? ''));
            foreach ($threads as $idx => $thr) {
                if (($thr['id'] ?? '') === $threadId && (int)($thr['unreadByAdmin'] ?? 0) > 0) {
                    $threads[$idx]['unreadByAdmin'] = 0;
                    $changed = true;
                    break;
                }
            }
        } else {
            $ident = resolvePhpSupportChatIdentity($db, $_SESSION['auth'], $rawChatToken);
            if ($ident['ownerKey'] !== '') {
                foreach ($threads as $idx => $thr) {
                    if (($thr['ownerKey'] ?? '') === $ident['ownerKey'] && (int)($thr['unreadByUser'] ?? 0) > 0) {
                        $threads[$idx]['unreadByUser'] = 0;
                        $changed = true;
                        break;
                    }
                }
            }
        }
        if ($changed) {
            $db['supportThreads'] = $threads;
            persistDbOrFail($db);
        }
        jsonResponse(200, array_merge(
            ['ok' => true],
            buildPhpSupportChatStateForCaller($db, $_SESSION['auth'], $rawChatToken)
        ));
    }

    case 'support_chat_delete': {
        requireRoles(['admin']);
        $threadId = trim((string)($body['threadId'] ?? ''));
        $threads = mergeSupportThreads($db['supportThreads'] ?? []);
        $before = count($threads);
        $threads = array_values(array_filter($threads, static function (array $t) use ($threadId): bool {
            return ($t['id'] ?? '') !== $threadId;
        }));
        if (count($threads) === $before) {
            jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบห้องสนทนาที่ต้องการลบ']);
        }
        $db['supportThreads'] = $threads;
        persistDbOrFail($db);
        jsonResponse(200, array_merge(
            ['ok' => true, 'message' => 'ลบห้องสนทนาเรียบร้อยแล้ว'],
            buildPhpSupportChatStateForCaller($db, $_SESSION['auth'])
        ));
    }

    default:
        jsonResponse(404, ['ok' => false, 'error' => 'ไม่พบคำสั่งที่ร้องขอ']);
}
