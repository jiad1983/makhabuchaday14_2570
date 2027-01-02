<?php
declare(strict_types=1);

define('APP_ROOT', __DIR__);
define('DATA_DIR', APP_ROOT . DIRECTORY_SEPARATOR . 'data');
define('UPLOADS_DIR', APP_ROOT . DIRECTORY_SEPARATOR . 'uploads');
define('DB_FILE', DATA_DIR . DIRECTORY_SEPARATOR . 'db.json');

define('EVENT_DATE_TH', 'วันพฤหัสบดีที่ 18 กุมภาพันธ์ พ.ศ. 2570');
define('EVENT_TITLE_TH', 'งานสัปดาห์ส่งเสริมวันสำคัญทางพระพุทธศาสนาวันมาฆบูชา ครั้งที่ 14 ประจำปี 2570');
define('EVENT_VENUE_TH', 'วัดหนองบัว และโรงเรียนบ้านหนองบัว ตำบลหนองบัว อำเภอศีขรภูมิ จังหวัดสุรินทร์');
define('EVENT_SHORT_DATE_TH', '18 กุมภาพันธ์ 2570');
define('EVENT_EDITION_DEFAULT', '14');
define('EVENT_YEAR_DEFAULT', '2570');
define('EVENT_CARD_BADGE_TH', 'วันมาฆบูชา ครั้งที่ 14 ปี 2570');
define('EVENT_ORGANIZER_TH', 'คณะกรรมการจัดงานโครงการวันมาฆบูชา ครั้งที่ 14');
define('EVENT_COUNTDOWN_DEFAULT', '2027-02-18T08:30:00+07:00');

define('UPLOAD_CATEGORIES', ['students', 'coaches', 'judges', 'backgrounds', 'documents', 'announcements']);
define('DOCUMENT_KEYS', ['suthibat', 'sitemap', 'schedule', 'orders', 'invitation', 'manual']);
define('DRAW_ELIGIBLE_COMPETITION_IDS', ['comp-1', 'comp-2', 'comp-3', 'comp-4', 'comp-8', 'comp-9']);

function isDrawEligibleCompetition(string $compId): bool
{
    return in_array($compId, DRAW_ELIGIBLE_COMPETITION_IDS, true);
}

function isTwoRoundCompetition(string $compId): bool
{
    return $compId === 'comp-3' || $compId === 'comp-4';
}

function isSameJudgePanelCompetition(string $compIdA, string $compIdB): bool
{
    $a = trim($compIdA);
    $b = trim($compIdB);
    if ($a === '' || $b === '') {
        return false;
    }
    return $a === $b || (isTwoRoundCompetition($a) && isTwoRoundCompetition($b));
}

function normalizeJudgePanelCompetitionId(string $compId): string
{
    $clean = trim($compId);
    return $clean === 'comp-4' ? 'comp-3' : $clean;
}

function normalizeCompetitionOrdersMap($raw): array
{
    if (!is_array($raw)) {
        return [];
    }
    $cleanText = static function ($val, int $maxLen): string {
        $collapsed = trim((string)preg_replace('/\s+/u', ' ', (string)$val));
        if (function_exists('mb_substr')) {
            return mb_substr($collapsed, 0, $maxLen, 'UTF-8');
        }
        return substr($collapsed, 0, $maxLen);
    };
    $out = [];
    foreach ($raw as $rawKey => $item) {
        $key = trim((string)$rawKey);
        if ($key === '' || strpos($key, '__') === false || !is_array($item)) {
            continue;
        }
        $rawOrder = is_array($item['order'] ?? null) ? $item['order'] : [];
        $order = [];
        $seen = [];
        foreach ($rawOrder as $rid) {
            $regId = trim((string)$rid);
            if ($regId === '' || isset($seen[$regId])) {
                continue;
            }
            $seen[$regId] = true;
            $order[] = $regId;
        }
        if (count($order) === 0) {
            continue;
        }
        $round = (($item['round'] ?? 'qualifying') === 'final') ? 'final' : 'qualifying';
        $drawCount = is_numeric($item['drawCount'] ?? null) ? max(1, (int)$item['drawCount']) : 1;
        $out[$key] = [
            'order' => $order,
            'drawnAt' => (is_string($item['drawnAt'] ?? null) && trim($item['drawnAt']) !== '') ? trim($item['drawnAt']) : gmdate('c'),
            'drawnByJudgeId' => $cleanText($item['drawnByJudgeId'] ?? '', 80),
            'drawnByName' => $cleanText($item['drawnByName'] ?? '', 120),
            'drawCount' => $drawCount,
            'round' => $round,
            'onlyCheckedIn' => !empty($item['onlyCheckedIn']),
        ];
    }
    return $out;
}

function getDefaultDocuments(): array
{
    return [
        'suthibat' => [
            'key' => 'suthibat',
            'title' => 'สูจิบัตร',
            'fileUrl' => '',
            'fileName' => '',
            'mimeType' => '',
            'fileSize' => 0,
            'updatedAt' => '',
            'visible' => true,
            'downloadCount' => 0,
            'previewCount' => 0,
        ],
        'sitemap' => [
            'key' => 'sitemap',
            'title' => 'แผนผังจัดงาน',
            'fileUrl' => '',
            'fileName' => '',
            'mimeType' => '',
            'fileSize' => 0,
            'updatedAt' => '',
            'visible' => true,
            'downloadCount' => 0,
            'previewCount' => 0,
        ],
        'schedule' => [
            'key' => 'schedule',
            'title' => 'กำหนดการ',
            'fileUrl' => '',
            'fileName' => '',
            'mimeType' => '',
            'fileSize' => 0,
            'updatedAt' => '',
            'visible' => true,
            'downloadCount' => 0,
            'previewCount' => 0,
        ],
        'orders' => [
            'key' => 'orders',
            'title' => 'คำสั่ง',
            'fileUrl' => '',
            'fileName' => '',
            'mimeType' => '',
            'fileSize' => 0,
            'updatedAt' => '',
            'visible' => true,
            'downloadCount' => 0,
            'previewCount' => 0,
        ],
        'invitation' => [
            'key' => 'invitation',
            'title' => 'หนังสือเชิญ',
            'fileUrl' => '',
            'fileName' => '',
            'mimeType' => '',
            'fileSize' => 0,
            'updatedAt' => '',
            'visible' => true,
            'downloadCount' => 0,
            'previewCount' => 0,
        ],
        'manual' => [
            'key' => 'manual',
            'title' => 'คู่มือการใช้ระบบ',
            'fileUrl' => '',
            'fileName' => '',
            'mimeType' => '',
            'fileSize' => 0,
            'updatedAt' => '',
            'visible' => true,
            'downloadCount' => 0,
            'previewCount' => 0,
        ],
    ];
}

function mergeDocumentsMap(array $rawDocs): array
{
    $defaults = getDefaultDocuments();
    foreach (DOCUMENT_KEYS as $k) {
        if (!empty($rawDocs[$k]) && is_array($rawDocs[$k])) {
            $item = $rawDocs[$k];
            $defaults[$k] = [
                'key' => $k,
                'title' => $defaults[$k]['title'],
                'fileUrl' => trim((string)($item['fileUrl'] ?? '')),
                'fileName' => trim((string)($item['fileName'] ?? '')),
                'mimeType' => trim((string)($item['mimeType'] ?? '')),
                'fileSize' => max(0, (int)($item['fileSize'] ?? 0)),
                'updatedAt' => trim((string)($item['updatedAt'] ?? '')),
                'visible' => array_key_exists('visible', $item) ? (bool)$item['visible'] : true,
                'downloadCount' => max(0, (int)($item['downloadCount'] ?? 0)),
                'previewCount' => max(0, (int)($item['previewCount'] ?? 0)),
            ];
        }
    }
    return $defaults;
}

function getPhpBangkokDateString(): string
{
    try {
        return (new DateTimeImmutable('now', new DateTimeZone('Asia/Bangkok')))->format('Y-m-d');
    } catch (Throwable $e) {
        return gmdate('Y-m-d', time() + 7 * 3600);
    }
}

function getDefaultVisitorStats(): array
{
    return [
        'totalVisits' => 0,
        'todayVisits' => 0,
        'todayDate' => getPhpBangkokDateString(),
        'dailyCounts' => [],
        'updatedAt' => '',
    ];
}

function mergeVisitorStats($raw): array
{
    $todayStr = getPhpBangkokDateString();
    $def = getDefaultVisitorStats();
    if (!is_array($raw)) {
        return $def;
    }
    $totalVisits = max(0, (int)($raw['totalVisits'] ?? 0));
    $rawDate = trim((string)($raw['todayDate'] ?? ''));
    $rawDaily = is_array($raw['dailyCounts'] ?? null) ? $raw['dailyCounts'] : [];
    $dailyCounts = [];
    foreach ($rawDaily as $dk => $dv) {
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$dk)) {
            $cnt = max(0, (int)$dv);
            if ($cnt > 0) {
                $dailyCounts[(string)$dk] = $cnt;
            }
        }
    }
    ksort($dailyCounts);
    if (count($dailyCounts) > 90) {
        $dailyCounts = array_slice($dailyCounts, -90, 90, true);
    }
    $todayVisits = ($rawDate === $todayStr)
        ? max(0, (int)($raw['todayVisits'] ?? 0))
        : (int)($dailyCounts[$todayStr] ?? 0);
    if ($todayVisits > $totalVisits) {
        $totalVisits = $todayVisits;
    }
    return [
        'totalVisits' => $totalVisits,
        'todayVisits' => $todayVisits,
        'todayDate' => $todayStr,
        'dailyCounts' => $dailyCounts,
        'updatedAt' => trim((string)($raw['updatedAt'] ?? '')),
    ];
}

function mergeTrophyCheckIns($raw): array
{
    if (!is_array($raw)) {
        return [];
    }
    $out = [];
    foreach ($raw as $regId => $item) {
        $id = trim((string)$regId);
        if ($id === '' || !is_array($item)) {
            continue;
        }
        $rawStatus = trim((string)($item['status'] ?? ''));
        $status = ($rawStatus === 'received') ? 'received' : 'registered';
        $checkedIn = array_key_exists('checkedIn', $item) ? (bool)$item['checkedIn'] : true;
        if (!$checkedIn && $status !== 'received') {
            continue;
        }
        $out[$id] = [
            'status' => $status,
            'checkedIn' => true,
            'checkedInAt' => trim((string)($item['checkedInAt'] ?? '')),
            'receivedAt' => trim((string)($item['receivedAt'] ?? '')),
            'updatedBy' => trim((string)($item['updatedBy'] ?? '')),
            'recipientName' => trim((string)($item['recipientName'] ?? '')),
            'note' => trim((string)($item['note'] ?? '')),
        ];
    }
    return $out;
}

function syncPhpVisitorHeartbeat(?string $visitorId = null): int
{
    ensureStorageDirs();
    $filePath = DATA_DIR . DIRECTORY_SEPARATOR . 'visitor_active.json';
    $now = time();
    $ttl = 300; // 5 minutes
    $validVisitor = ($visitorId !== null && preg_match('/^[A-Za-z0-9_-]{8,80}$/', $visitorId));

    // Fast read path (LOCK_SH) when reading count or when visitor was written within the last 30s
    if (is_file($filePath)) {
        $rfp = @fopen($filePath, 'r');
        if ($rfp) {
            flock($rfp, LOCK_SH);
            $raw = stream_get_contents($rfp);
            flock($rfp, LOCK_UN);
            fclose($rfp);
            $decoded = json_decode((string)$raw, true);
            if (is_array($decoded)) {
                $aliveCount = 0;
                $hasFreshVisitor = false;
                $hasExpired = false;
                foreach ($decoded as $vid => $ts) {
                    if (!is_numeric($ts) || ($now - (int)$ts) > $ttl) {
                        $hasExpired = true;
                    } else {
                        $aliveCount++;
                        if ($validVisitor && (string)$vid === $visitorId && ($now - (int)$ts) < 30) {
                            $hasFreshVisitor = true;
                        }
                    }
                }
                if (!$validVisitor || $hasFreshVisitor) {
                    if (!$hasExpired || !$validVisitor) {
                        return $aliveCount;
                    }
                }
            }
        }
    }

    if (!$validVisitor) {
        return 0;
    }

    $fp = @fopen($filePath, 'c+');
    if (!$fp) {
        return 1;
    }
    flock($fp, LOCK_EX);
    $raw = stream_get_contents($fp);
    $decoded = json_decode((string)$raw, true);
    $active = is_array($decoded) ? $decoded : [];
    foreach ($active as $vid => $ts) {
        if (!is_numeric($ts) || ($now - (int)$ts) > $ttl) {
            unset($active[$vid]);
        }
    }
    $active[$visitorId] = $now;
    rewind($fp);
    ftruncate($fp, 0);
    fwrite($fp, json_encode($active, JSON_UNESCAPED_UNICODE));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return count($active);
}

function getPhpVisitorClientStats(array $db): array
{
    $stats = mergeVisitorStats($db['visitorStats'] ?? null);
    return [
        'totalVisits' => $stats['totalVisits'],
        'todayVisits' => $stats['todayVisits'],
        'todayDate' => $stats['todayDate'],
        'onlineCount' => syncPhpVisitorHeartbeat(null),
        'updatedAt' => $stats['updatedAt'],
    ];
}

function getPhpJudgeActiveMap(): array
{
    ensureStorageDirs();
    $filePath = DATA_DIR . DIRECTORY_SEPARATOR . 'judge_active.json';
    if (!is_file($filePath)) {
        return [];
    }
    $fp = @fopen($filePath, 'r');
    if (!$fp) {
        return [];
    }
    flock($fp, LOCK_SH);
    $raw = stream_get_contents($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    $decoded = json_decode((string)$raw, true);
    if (!is_array($decoded)) {
        return [];
    }
    $now = time();
    $ttl = 300; // 5 minutes
    $out = [];
    foreach ($decoded as $jid => $ts) {
        $key = (string)$jid;
        if ($key !== '' && is_numeric($ts) && ($now - (int)$ts) <= $ttl) {
            $out[$key] = (int)$ts;
        }
    }
    return $out;
}

function touchPhpJudgePresence(?string $judgeId, ?int $timestamp = null): void
{
    $jid = trim((string)($judgeId ?? ''));
    if ($jid === '') {
        return;
    }
    $now = time();
    $ttl = 300; // 5 minutes
    $ts = $timestamp !== null ? $timestamp : $now;
    if (($now - $ts) > $ttl) {
        return;
    }
    ensureStorageDirs();
    $filePath = DATA_DIR . DIRECTORY_SEPARATOR . 'judge_active.json';

    // Fast read path: skip LOCK_EX rewrite if judge timestamp was already updated within the last 30s
    if ($timestamp === null && is_file($filePath)) {
        $rfp = @fopen($filePath, 'r');
        if ($rfp) {
            flock($rfp, LOCK_SH);
            $rawRead = stream_get_contents($rfp);
            flock($rfp, LOCK_UN);
            fclose($rfp);
            $decodedRead = json_decode((string)$rawRead, true);
            if (is_array($decodedRead) && isset($decodedRead[$jid]) && is_numeric($decodedRead[$jid])) {
                if (($now - (int)$decodedRead[$jid]) < 30) {
                    return;
                }
            }
        }
    }

    $fp = @fopen($filePath, 'c+');
    if (!$fp) {
        return;
    }
    flock($fp, LOCK_EX);
    $raw = stream_get_contents($fp);
    $decoded = json_decode((string)$raw, true);
    $active = is_array($decoded) ? $decoded : [];
    foreach ($active as $k => $v) {
        if (!is_numeric($v) || ($now - (int)$v) > $ttl) {
            unset($active[$k]);
        }
    }
    $prev = isset($active[$jid]) && is_numeric($active[$jid]) ? (int)$active[$jid] : 0;
    if ($ts >= $prev) {
        $active[$jid] = $ts;
    }
    rewind($fp);
    ftruncate($fp, 0);
    fwrite($fp, json_encode($active, JSON_UNESCAPED_UNICODE));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
}

function clearPhpJudgePresence(?string $judgeId): void
{
    $jid = trim((string)($judgeId ?? ''));
    if ($jid === '') {
        return;
    }
    ensureStorageDirs();
    $filePath = DATA_DIR . DIRECTORY_SEPARATOR . 'judge_active.json';
    if (!is_file($filePath)) {
        return;
    }
    $fp = @fopen($filePath, 'c+');
    if (!$fp) {
        return;
    }
    flock($fp, LOCK_EX);
    $raw = stream_get_contents($fp);
    $decoded = json_decode((string)$raw, true);
    $active = is_array($decoded) ? $decoded : [];
    $now = time();
    $ttl = 300; // 5 minutes
    unset($active[$jid]);
    foreach ($active as $k => $v) {
        if (!is_numeric($v) || ($now - (int)$v) > $ttl) {
            unset($active[$k]);
        }
    }
    rewind($fp);
    ftruncate($fp, 0);
    fwrite($fp, json_encode($active, JSON_UNESCAPED_UNICODE));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
}

function getDefaultNewsTicker(): array
{
    return [
        'enabled' => true,
        'text' => 'ขอเชิญชวนสถานศึกษาในเขตอำเภอศีขรภูมิ ส่งนักเรียนเข้าร่วมการแข่งขันทักษะทางพระพุทธศาสนา เนื่องในเทศกาลวันมาฆบูชา ครั้งที่ 14 ประจำปี 2570 ณ วัดจอมพระ • ติดตามตารางการแข่งขัน ดาวน์โหลดเอกสาร และตรวจสอบประกาศผลคะแนนได้ผ่านระบบนี้',
    ];
}

function mergeNewsTicker($raw): array
{
    $def = getDefaultNewsTicker();
    if (!is_array($raw)) {
        return $def;
    }
    $enabled = array_key_exists('enabled', $raw) ? (bool)$raw['enabled'] : $def['enabled'];
    $text = array_key_exists('text', $raw)
        ? trim((string)preg_replace('/\s+/u', ' ', (string)$raw['text']))
        : $def['text'];
    if (function_exists('mb_substr')) {
        $text = mb_substr($text, 0, 800, 'UTF-8');
    } else {
        $text = substr($text, 0, 800);
    }
    return [
        'enabled' => $enabled,
        'text' => $text,
    ];
}

function sanitizePhpAnnouncementUrl($rawUrl, string $mediaType): string
{
    $trimmed = trim((string)($rawUrl ?? ''));
    if ($trimmed === '') {
        return '';
    }
    if (preg_match('/["\'<>`\\\\]/', $trimmed) || preg_match('/^(javascript|data|vbscript|file):/i', $trimmed)) {
        return '';
    }
    if ($mediaType === 'image') {
        if (preg_match('/^\/?(uploads\/announcements\/[a-zA-Z0-9_\-]+\.(png|jpg|jpeg|gif|webp))$/i', $trimmed, $m)) {
            return $m[1];
        }
    } else {
        if (preg_match('/^\/?(uploads\/announcements\/[a-zA-Z0-9_\-]+\.(mp4|webm|mov|m4v))$/i', $trimmed, $m)) {
            return $m[1];
        }
    }
    if (preg_match('/^https?:\/\/\S+$/i', $trimmed)) {
        $parts = @parse_url($trimmed);
        if (is_array($parts) && !empty($parts['scheme']) && in_array(strtolower((string)$parts['scheme']), ['http', 'https'], true) && !empty($parts['host'])) {
            return $trimmed;
        }
    }
    return '';
}

function getDefaultAnnouncementBoard(): array
{
    return [
        'enabled' => true,
        'items' => [],
    ];
}

function mergeAnnouncementBoard($raw): array
{
    $def = getDefaultAnnouncementBoard();
    if (!is_array($raw)) {
        return $def;
    }
    $enabled = array_key_exists('enabled', $raw) ? (bool)$raw['enabled'] : true;
    $rawItems = is_array($raw['items'] ?? null) ? $raw['items'] : [];
    $items = [];
    foreach ($rawItems as $it) {
        if (!is_array($it)) {
            continue;
        }
        $id = trim((string)($it['id'] ?? ''));
        $titleRaw = trim((string)($it['title'] ?? ''));
        $title = function_exists('mb_substr') ? mb_substr($titleRaw, 0, 180, 'UTF-8') : substr($titleRaw, 0, 180);
        $descRaw = trim((string)($it['description'] ?? ''));
        $description = function_exists('mb_substr') ? mb_substr($descRaw, 0, 600, 'UTF-8') : substr($descRaw, 0, 600);
        $mediaType = (($it['mediaType'] ?? '') === 'video') ? 'video' : 'image';
        $mediaUrl = sanitizePhpAnnouncementUrl($it['mediaUrl'] ?? '', $mediaType);
        if ($id === '' || $title === '' || $mediaUrl === '') {
            continue;
        }
        $items[] = [
            'id' => $id,
            'title' => $title,
            'description' => $description,
            'mediaType' => $mediaType,
            'mediaUrl' => $mediaUrl,
            'visible' => array_key_exists('visible', $it) ? (bool)$it['visible'] : true,
            'createdAt' => trim((string)($it['createdAt'] ?? '')) ?: gmdate('c'),
        ];
    }
    return [
        'enabled' => $enabled,
        'items' => $items,
    ];
}

function getDefaultEventConfig(): array
{
    return [
        'edition' => EVENT_EDITION_DEFAULT,
        'year' => EVENT_YEAR_DEFAULT,
        'eventTitle' => EVENT_TITLE_TH,
        'eventDateLabel' => EVENT_DATE_TH,
        'eventShortDateLabel' => EVENT_SHORT_DATE_TH,
        'cardBadgeText' => EVENT_CARD_BADGE_TH,
        'organizerLabel' => EVENT_ORGANIZER_TH,
        'venueLabel' => EVENT_VENUE_TH,
        'countdownTarget' => EVENT_COUNTDOWN_DEFAULT,
    ];
}

function mergeEventConfig($raw): array
{
    $def = getDefaultEventConfig();
    if (!is_array($raw)) {
        return $def;
    }
    $cleanStr = static function ($v, string $fallback, int $maxLen): string {
        if (!is_string($v)) {
            return $fallback;
        }
        $trimmed = trim((string)preg_replace('/\s+/u', ' ', $v));
        if ($trimmed === '') {
            return $fallback;
        }
        return function_exists('mb_substr') ? mb_substr($trimmed, 0, $maxLen, 'UTF-8') : substr($trimmed, 0, $maxLen);
    };
    $compactStr = static function ($v, string $fallback, int $maxLen): string {
        if (!is_string($v)) {
            return $fallback;
        }
        $trimmed = trim((string)preg_replace('/\s+/u', '', $v));
        if ($trimmed === '') {
            return $fallback;
        }
        return function_exists('mb_substr') ? mb_substr($trimmed, 0, $maxLen, 'UTF-8') : substr($trimmed, 0, $maxLen);
    };
    $countdownRaw = is_string($raw['countdownTarget'] ?? null) ? trim($raw['countdownTarget']) : '';
    $countdown = $def['countdownTarget'];
    if ($countdownRaw !== '') {
        $cand = $countdownRaw;
        if (preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/', $cand)) {
            $cand .= ':00+07:00';
        } elseif (preg_match('/^\d{4}-\d{2}-\d{2}$/', $cand)) {
            $cand .= 'T08:30:00+07:00';
        }
        if (strtotime($cand) !== false) {
            $countdown = substr($cand, 0, 40);
        }
    }
    return [
        'edition' => $compactStr($raw['edition'] ?? null, $def['edition'], 12),
        'year' => $compactStr($raw['year'] ?? null, $def['year'], 12),
        'eventTitle' => $cleanStr($raw['eventTitle'] ?? null, $def['eventTitle'], 260),
        'eventDateLabel' => $cleanStr($raw['eventDateLabel'] ?? null, $def['eventDateLabel'], 140),
        'eventShortDateLabel' => $cleanStr($raw['eventShortDateLabel'] ?? null, $def['eventShortDateLabel'], 80),
        'cardBadgeText' => $cleanStr($raw['cardBadgeText'] ?? null, $def['cardBadgeText'], 120),
        'organizerLabel' => $cleanStr($raw['organizerLabel'] ?? null, $def['organizerLabel'], 180),
        'venueLabel' => $cleanStr($raw['venueLabel'] ?? null, $def['venueLabel'], 260),
        'countdownTarget' => $countdown,
    ];
}

function getDefaultCertNumberConfig(): array
{
    return [
        'prefix' => 'จอ.0010.มฆ',
        'year' => '2570',
        'digits' => 3,
        'codes' => [
            'student' => 'ผข',
            'coach' => 'คฝ',
            'director' => 'ผอ',
            'school' => 'รร',
            'judge' => 'กต',
            'organizer' => 'กจ',
        ],
        'startSeq' => [
            'student' => 1,
            'coach' => 1,
            'director' => 1,
            'school' => 1,
            'judge' => 1,
            'organizer' => 1,
        ],
        'overrides' => new stdClass(),
    ];
}

function mergeCertNumberConfig($raw): array
{
    $def = getDefaultCertNumberConfig();
    if (!is_array($raw)) {
        return $def;
    }
    $cleanStr = static function ($v, string $fallback, int $maxLen): string {
        if (!is_string($v)) {
            return $fallback;
        }
        $trimmed = trim((string)preg_replace('/\s+/u', ' ', $v));
        if ($trimmed === '') {
            return $fallback;
        }
        return function_exists('mb_substr') ? mb_substr($trimmed, 0, $maxLen, 'UTF-8') : substr($trimmed, 0, $maxLen);
    };
    $prefix = $cleanStr($raw['prefix'] ?? null, $def['prefix'], 60);
    $yearRaw = is_string($raw['year'] ?? null) ? trim((string)preg_replace('/\s+/u', '', (string)$raw['year'])) : '';
    $year = $yearRaw !== '' ? (function_exists('mb_substr') ? mb_substr($yearRaw, 0, 12, 'UTF-8') : substr($yearRaw, 0, 12)) : $def['year'];
    $digits = (int)($raw['digits'] ?? $def['digits']);
    if ($digits < 2) {
        $digits = 2;
    } elseif ($digits > 6) {
        $digits = 6;
    }

    $rawCodes = is_array($raw['codes'] ?? null) ? $raw['codes'] : [];
    $rawStart = is_array($raw['startSeq'] ?? null) ? $raw['startSeq'] : [];
    $cleanStart = static function ($v, int $fallback): int {
        $n = (int)$v;
        if ($n < 1) {
            return $fallback;
        }
        return min(999999, $n);
    };

    $overrides = [];
    if (is_array($raw['overrides'] ?? null)) {
        foreach ($raw['overrides'] as $k => $v) {
            $key = trim((string)$k);
            $val = is_string($v) ? trim((string)preg_replace('/\s+/u', ' ', $v)) : '';
            if ($key !== '' && $val !== '') {
                $keyShort = function_exists('mb_substr') ? mb_substr($key, 0, 120, 'UTF-8') : substr($key, 0, 120);
                $valShort = function_exists('mb_substr') ? mb_substr($val, 0, 100, 'UTF-8') : substr($val, 0, 100);
                $overrides[$keyShort] = $valShort;
            }
        }
    }

    return [
        'prefix' => $prefix,
        'year' => $year,
        'digits' => $digits,
        'codes' => [
            'student' => $cleanStr($rawCodes['student'] ?? null, $def['codes']['student'], 20),
            'coach' => $cleanStr($rawCodes['coach'] ?? null, $def['codes']['coach'], 20),
            'director' => $cleanStr($rawCodes['director'] ?? null, $def['codes']['director'], 20),
            'school' => $cleanStr($rawCodes['school'] ?? null, $def['codes']['school'], 20),
            'judge' => $cleanStr($rawCodes['judge'] ?? null, $def['codes']['judge'], 20),
            'organizer' => $cleanStr($rawCodes['organizer'] ?? null, $def['codes']['organizer'], 20),
        ],
        'startSeq' => [
            'student' => $cleanStart($rawStart['student'] ?? $def['startSeq']['student'], $def['startSeq']['student']),
            'coach' => $cleanStart($rawStart['coach'] ?? $def['startSeq']['coach'], $def['startSeq']['coach']),
            'director' => $cleanStart($rawStart['director'] ?? $def['startSeq']['director'], $def['startSeq']['director']),
            'school' => $cleanStart($rawStart['school'] ?? $def['startSeq']['school'], $def['startSeq']['school']),
            'judge' => $cleanStart($rawStart['judge'] ?? $def['startSeq']['judge'], $def['startSeq']['judge']),
            'organizer' => $cleanStart($rawStart['organizer'] ?? $def['startSeq']['organizer'], $def['startSeq']['organizer']),
        ],
        'overrides' => count($overrides) === 0 ? new stdClass() : $overrides,
    ];
}

function getStoreFiles(): array
{
    return [
        'system' => DATA_DIR . DIRECTORY_SEPARATOR . 'system.json',
        'schools' => DATA_DIR . DIRECTORY_SEPARATOR . 'schools.json',
        'judges' => DATA_DIR . DIRECTORY_SEPARATOR . 'judges.json',
        'managers' => DATA_DIR . DIRECTORY_SEPARATOR . 'managers.json',
        'registrars' => DATA_DIR . DIRECTORY_SEPARATOR . 'registrars.json',
        'schedules' => DATA_DIR . DIRECTORY_SEPARATOR . 'schedules.json',
        'registrations' => DATA_DIR . DIRECTORY_SEPARATOR . 'registrations.json',
        'scores' => DATA_DIR . DIRECTORY_SEPARATOR . 'scores.json',
        'criteria' => DATA_DIR . DIRECTORY_SEPARATOR . 'criteria.json',
        'dharma_claims' => DATA_DIR . DIRECTORY_SEPARATOR . 'dharma_claims.json',
    ];
}

function ensureStorageDirs(): void
{
    if (!is_dir(DATA_DIR)) {
        @mkdir(DATA_DIR, 0755, true);
    }
    if (!is_dir(UPLOADS_DIR)) {
        @mkdir(UPLOADS_DIR, 0755, true);
    }
    foreach (UPLOAD_CATEGORIES as $cat) {
        $subDir = UPLOADS_DIR . DIRECTORY_SEPARATOR . $cat;
        if (!is_dir($subDir)) {
            @mkdir($subDir, 0755, true);
        }
    }
    $dataHtaccess = DATA_DIR . DIRECTORY_SEPARATOR . '.htaccess';
    if (!file_exists($dataHtaccess)) {
        @file_put_contents(
            $dataHtaccess,
            "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Order allow,deny\n  Deny from all\n</IfModule>\n"
        );
    }
    $uploadsHtaccess = UPLOADS_DIR . DIRECTORY_SEPARATOR . '.htaccess';
    if (!file_exists($uploadsHtaccess)) {
        @file_put_contents(
            $uploadsHtaccess,
            "<FilesMatch \"\\.(php|phtml|php3|php4|php5|php7|php8|phar|pl|py|cgi|sh)$\">\n  <IfModule mod_authz_core.c>\n    Require all denied\n  </IfModule>\n  <IfModule !mod_authz_core.c>\n    Order allow,deny\n    Deny from all\n  </IfModule>\n</FilesMatch>\n"
        );
    }
}

function getLevelsStandard(): array
{
    return [
        'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
        'มัธยมศึกษาตอนต้น (ม.1-ม.3)',
        'มัธยมศึกษาตอนปลาย (ม.4-ม.6)',
    ];
}

function getLevelsUnlimited(): array
{
    return ['ไม่จำกัดระดับ'];
}

function getCompetitions(): array
{
    $std = getLevelsStandard();
    $unl = getLevelsUnlimited();
    return [
        [
            'id' => 'comp-1',
            'name' => 'การบรรยายธรรม',
            'type' => 'เดี่ยว',
            'teamSize' => 1,
            'levels' => $std,
            'requiresSongs' => false,
            'accentColor' => 'amber',
        ],
        [
            'id' => 'comp-2',
            'name' => 'การเล่านิทานธรรม',
            'type' => 'เดี่ยว',
            'teamSize' => 1,
            'levels' => $std,
            'requiresSongs' => false,
            'accentColor' => 'emerald',
        ],
        [
            'id' => 'comp-3',
            'name' => 'การร้องเพลงไทยลูกทุ่งส่งเสริมคุณธรรม (ชาย)',
            'type' => 'เดี่ยว',
            'teamSize' => 1,
            'levels' => $std,
            'requiresSongs' => true,
            'accentColor' => 'sky',
        ],
        [
            'id' => 'comp-4',
            'name' => 'การร้องเพลงไทยลูกทุ่งส่งเสริมคุณธรรม (หญิง)',
            'type' => 'เดี่ยว',
            'teamSize' => 1,
            'levels' => $std,
            'requiresSongs' => true,
            'accentColor' => 'pink',
        ],
        [
            'id' => 'comp-5',
            'name' => 'การวาดภาพลายเส้น',
            'type' => 'เดี่ยว',
            'teamSize' => 1,
            'levels' => $std,
            'requiresSongs' => false,
            'accentColor' => 'purple',
        ],
        [
            'id' => 'comp-6',
            'name' => 'การเขียนเรียงความแก้กระทู้ธรรม ธรรมศึกษาชั้นตรี',
            'type' => 'เดี่ยว',
            'teamSize' => 1,
            'levels' => $std,
            'requiresSongs' => false,
            'accentColor' => 'violet',
        ],
        [
            'id' => 'comp-7',
            'name' => 'ตอบปัญหาธรรมะ',
            'type' => 'ทีมละ 2 คน',
            'teamSize' => 2,
            'levels' => $std,
            'requiresSongs' => false,
            'accentColor' => 'cyan',
        ],
        [
            'id' => 'comp-8',
            'name' => 'การกล่าวคำอาราธนาและถวายทานในพุทธศาสนพิธี',
            'type' => 'ทีมละ 5 คน',
            'teamSize' => 5,
            'levels' => $std,
            'requiresSongs' => false,
            'accentColor' => 'yellow',
        ],
        [
            'id' => 'comp-9',
            'name' => 'การสวดมนต์หมู่สรรเสริญพระรัตนตรัย  ทำนองสรภัญญะ (หญิงล้วน)',
            'type' => 'ทีมละ 5 คน',
            'teamSize' => 5,
            'levels' => $std,
            'requiresSongs' => false,
            'accentColor' => 'teal',
        ],
        [
            'id' => 'comp-10',
            'name' => 'การจัดโต๊ะหมู่บูชา หมู่ 7',
            'type' => 'ทีมละ 10 คน',
            'teamSize' => 10,
            'levels' => $unl,
            'requiresSongs' => false,
            'accentColor' => 'orange',
        ],
    ];
}

function getDefaultCompetitionCriteria(string $competitionId): array
{
    switch ($competitionId) {
        case 'comp-1':
            return [
                ['key' => 'dt1', 'label' => '๑) การปรากฏตัวและมารยาทไทย', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
                ['key' => 'dt2', 'label' => '๒) กล่าวทักทายที่ประชุม และอารัมภบท', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
                ['key' => 'dt3', 'label' => '๓) เนื้อหาของการบรรยายมีความต่อเนื่อง มีเหตุผลและความเหมาะสมกลมกลืน', 'max' => 30, 'maxLabel' => '๓๐ คะแนน'],
                ['key' => 'dt4', 'label' => '๔) การใช้ภาษา ถ้อยคำสำเนียง และออกเสียงอักขระควบกล้ำชัดเจน', 'max' => 20, 'maxLabel' => '๒๐ คะแนน'],
                ['key' => 'dt5', 'label' => '๕) บุคลิกลักษณะ การใช้สายตา และลีลาท่าทาง', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
                ['key' => 'dt6', 'label' => '๖) การกล่าวสรุปจบ', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
                ['key' => 'dt7', 'label' => '๗) การรักษาเวลา', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
            ];
        case 'comp-2':
            return [
                ['key' => 'st1', 'label' => '๑) มารยาทไทย กล่าวทักทายที่ประชุม และอารัมภบท', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
                ['key' => 'st2', 'label' => '๒) เนื้อหาสาระเน้นคุณธรรม จริยธรรม มีข้อคิด คติเตือนใจ', 'max' => 30, 'maxLabel' => '๓๐ คะแนน'],
                ['key' => 'st3', 'label' => '๓) การใช้ภาษาถูกต้องตามอักขระและความต่อเนื่องในการเล่า', 'max' => 20, 'maxLabel' => '๒๐ คะแนน'],
                ['key' => 'st4', 'label' => '๔) บุคลิกภาพ น้ำเสียง และลีลาท่าทาง', 'max' => 20, 'maxLabel' => '๒๐ คะแนน'],
                ['key' => 'st6', 'label' => '๖) ความคิดริเริ่มสร้างสรรค์ การใช้สื่อ อุปกรณ์เหมาะสม', 'max' => 15, 'maxLabel' => '๑๕ คะแนน'],
                ['key' => 'st7', 'label' => '๗) ใช้เวลาตามกำหนด', 'max' => 5, 'maxLabel' => '๕ คะแนน'],
            ];
        case 'comp-3':
        case 'comp-4':
            return [
                ['key' => 'fs1', 'label' => '๑) น้ำเสียง ความไพเราะของเสียง', 'max' => 30, 'maxLabel' => '30 คะแนน'],
                ['key' => 'fs2', 'label' => '๒) เทคนิคการขับร้อง', 'max' => 20, 'maxLabel' => '20 คะแนน'],
                ['key' => 'fs3', 'label' => '3) จังหวะ ทำนอง ถูกต้อง', 'max' => 25, 'maxLabel' => '25 คะแนน'],
                ['key' => 'fs4', 'label' => '4) อักขระวิธีถูกต้อง', 'max' => 15, 'maxLabel' => '15 คะแนน'],
                ['key' => 'fs5', 'label' => '5) บุคลิก ลีลา อารมณ์', 'max' => 10, 'maxLabel' => '10 คะแนน'],
            ];
        case 'comp-5':
            return [
                ['key' => 'ld1', 'label' => '๑) ลักษณะความสมบูรณ์ของเส้น ความถูกต้องของแสงเงา', 'max' => 30, 'maxLabel' => '30 คะแนน'],
                ['key' => 'ld2', 'label' => '๒) การจัดภาพ / องค์ประกอบ', 'max' => 20, 'maxLabel' => '20 คะแนน'],
                ['key' => 'ld3', 'label' => '๓) ความคิดสร้างสรรค์', 'max' => 20, 'maxLabel' => '20 คะแนน'],
                ['key' => 'ld4', 'label' => '๔) ความสมบูรณ์ ความประณีตของชิ้นงาน', 'max' => 20, 'maxLabel' => '20 คะแนน'],
                ['key' => 'ld5', 'label' => '๕) ความสอดคล้องกับหัวข้อที่กำหนด', 'max' => 10, 'maxLabel' => '10 คะแนน'],
            ];
        case 'comp-6':
            return [
                ['key' => 'es1', 'label' => '1) แต่งได้ครบตามกำหนด', 'max' => 15, 'maxLabel' => '๑๕ คะแนน'],
                ['key' => 'es2', 'label' => '2) อ้างสุภาษิตที่เชื่อมได้ตามกฎ และบอกที่มาได้ถูกต้อง', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
                ['key' => 'es3', 'label' => '3) ใช้ตัวอักษรแบบกระทรวงศึกษาธิการ', 'max' => 20, 'maxLabel' => '๒๐ คะแนน'],
                ['key' => 'es4', 'label' => '4) อธิบายความสมกับกระทู้ที่ตั้งไว้', 'max' => 30, 'maxLabel' => '๓๐ คะแนน'],
                ['key' => 'es5', 'label' => '5) ใช้ตัวสะกดการันต์ถูกต้อง (เขียนผิดซํ้าให้นับเป็น ๑ คํา)', 'max' => 15, 'maxLabel' => '๑๕ คะแนน'],
                ['key' => 'es6', 'label' => '6) สะอาดไม่เปรอะเปื้อน', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
            ];
        case 'comp-7':
            return [];
        case 'comp-8':
            return [
                ['key' => 'co1', 'label' => '1) มารยาทเรียบร้อยถูกต้องตามหลักศาสนพิธี', 'max' => 10, 'maxLabel' => 'จำนวน ๑๐ คะแนน'],
                ['key' => 'co2', 'label' => '2) ความถูกต้องของอักขระ', 'max' => 20, 'maxLabel' => 'จำนวน ๒๐ คะแนน'],
                ['key' => 'co3', 'label' => '3) ความถูกต้องของจังหวะ และวรรคตอน', 'max' => 15, 'maxLabel' => 'จำนวน ๑๕ คะแนน'],
                ['key' => 'co4', 'label' => '4) ความถูกต้องของทำนอง (ธรรมวัตร)', 'max' => 15, 'maxLabel' => 'จำนวน ๑๕ คะแนน'],
                ['key' => 'co5', 'label' => '5) ความไพเราะของน้ำเสียง', 'max' => 15, 'maxLabel' => 'จำนวน ๑๕ คะแนน'],
                ['key' => 'co6', 'label' => '6) ลำดับขั้นตอนถูกต้อง', 'max' => 15, 'maxLabel' => 'จำนวน ๑๕ คะแนน'],
                ['key' => 'co7', 'label' => '7) ความพร้อมเพรียงโดยรวม', 'max' => 10, 'maxLabel' => 'จำนวน ๑๐ คะแนน'],
            ];
        case 'comp-9':
            return [
                ['key' => 'ch1', 'label' => '๑) ความถูกต้องของอักขระ', 'max' => 20, 'maxLabel' => '๒๐ คะแนน'],
                ['key' => 'ch2', 'label' => '๒) ความถูกต้องของจังหวะ', 'max' => 20, 'maxLabel' => '๒๐ คะแนน'],
                ['key' => 'ch3', 'label' => '๓) ความถูกต้องของทำนอง', 'max' => 20, 'maxLabel' => '๒๐ คะแนน'],
                ['key' => 'ch4', 'label' => '๔) ความไพเราะของน้ำเสียง', 'max' => 20, 'maxLabel' => '๒๐ คะแนน'],
                ['key' => 'ch5', 'label' => '๕) มารยาทและท่าทาง', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
                ['key' => 'ch6', 'label' => '๖) ความพร้อมเพียงโดยรวม', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
            ];
        case 'comp-10':
            return [
                ['key' => 'al1', 'label' => '๑) ขั้นตอนกระบวนการการทำงาน', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
                ['key' => 'al2', 'label' => '๒) ความถูกต้องของโต๊ะหมู่ตามชนิดที่กำหนด และการจัดวางโต๊ะหมู่บูชา จะต้องประกอบไปด้วย พระพุทธรูปแจกัน พานพุ่ม ดอกไม้สด เชิงเทียน กระถางธูป', 'max' => 20, 'maxLabel' => '๒๐ คะแนน'],
                ['key' => 'al3', 'label' => '๓) ความประณีต สวยงาม ของเครื่องประดับตกแต่งและการจัดดอกไม้สด', 'max' => 30, 'maxLabel' => '๓๐ คะแนน'],
                ['key' => 'al4', 'label' => '๔) ความถูกต้องในการจัดโต๊ะหมู่บูชาตามแบบธรรมเนียมพิธีการ', 'max' => 20, 'maxLabel' => '๒๐ คะแนน'],
                ['key' => 'al5', 'label' => '๕) ความคิดสร้างสรรค์', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
                ['key' => 'al6', 'label' => '๖) สำเร็จทันเวลา', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
                ['key' => 'al7', 'label' => '๗) ความสะอาดเรียบร้อย', 'max' => 10, 'maxLabel' => '๑๐ คะแนน'],
            ];
        default:
            return [];
    }
}

function buildInitialSchedules(): array
{
    $map = [];
    $comps = getCompetitions();
    foreach ($comps as $idx => $comp) {
        foreach ($comp['levels'] as $lIdx => $lvl) {
            $key = $comp['id'] . '__' . $lvl;
            $startHour = 8 + ($idx % 4);
            $startMin = ($lIdx === 1) ? '30' : '00';
            $endHour = $startHour + 1;
            $map[$key] = [
                'venue' => EVENT_VENUE_TH . ' — ห้องที่ ' . ($idx + 1) . '.' . ($lIdx + 1),
                'dateLabel' => EVENT_DATE_TH,
                'timeRange' => sprintf('%02d.%s - %02d.%s น.', $startHour, $startMin, $endHour, $startMin),
                'notes' => 'รายงานตัวก่อนเวลาแข่งขัน 20 นาที',
            ];
        }
    }
    return $map;
}

function getDbDefaults(): array
{
    $criteriaMap = [];
    foreach (getCompetitions() as $comp) {
        $criteriaMap[$comp['id']] = getDefaultCompetitionCriteria($comp['id']);
    }
    return [
        'adminCredentials' => [
            'username' => 'admin',
            'displayName' => 'ผู้ดูแลระบบ',
        ],
        'registrationOpen' => true,
        'newsTicker' => getDefaultNewsTicker(),
        'announcementBoard' => getDefaultAnnouncementBoard(),
        'eventConfig' => getDefaultEventConfig(),
        'certNumberConfig' => getDefaultCertNumberConfig(),
        'menuPermissions' => [
            'student-card' => true,
            'coach-card' => true,
            'judge-card' => true,
            'judge-cert' => true,
            'school-cert' => true,
            'school-results' => true,
            'results' => true,
        ],
        'backgrounds' => [
            'bannerBgUrl' => '',
            'cardLogoUrl' => '',
            'studentCardBgUrl' => '',
            'coachCardBgUrl' => '',
            'judgeCardBgUrl' => '',
            'organizerCardBgUrl' => '',
            'certBgUrl' => '',
        ],
        'documents' => getDefaultDocuments(),
        'schools' => [],
        'judges' => [],
        'managers' => [],
        'registrars' => [],
        'organizingCommittee' => [],
        'schedules' => buildInitialSchedules(),
        'registrations' => [],
        'scores' => [],
        'scoreCriteriaDetails' => [],
        'roundScores' => [],
        'roundScoreCriteriaDetails' => [],
        'checkIns' => [],
        'evalMeta' => [],
        'absentRegs' => [],
        'recusedJudges' => [],
        'tieBreakNotes' => [],
        'trophyCheckIns' => [],
        'visitorStats' => getDefaultVisitorStats(),
        'dharmaQuizConfigs' => [],
        'dharmaQuizSheets' => [],
        'competitionOrders' => [],
        'customCriteriaByComp' => $criteriaMap,
    ];
}

function createInitialDb(): array
{
    $altarStudents = [];
    for ($i = 1; $i <= 10; $i++) {
        $altarStudents[] = [
            'name' => 'นักเรียนสมาชิกโต๊ะหมู่ที่ ' . $i,
            'photoUrl' => '',
        ];
    }

    $criteriaMap = [];
    foreach (getCompetitions() as $comp) {
        $criteriaMap[$comp['id']] = getDefaultCompetitionCriteria($comp['id']);
    }

    $defaultHash = password_hash('1234', PASSWORD_DEFAULT);
    $adminDefaultHash = password_hash('admin258456', PASSWORD_DEFAULT);

    return [
        'adminCredentials' => [
            'username' => 'admin',
            'passwordHash' => $adminDefaultHash,
            'displayName' => 'ผู้ดูแลระบบ',
        ],
        'registrationOpen' => true,
        'newsTicker' => getDefaultNewsTicker(),
        'announcementBoard' => getDefaultAnnouncementBoard(),
        'eventConfig' => getDefaultEventConfig(),
        'certNumberConfig' => getDefaultCertNumberConfig(),
        'menuPermissions' => [
            'student-card' => true,
            'coach-card' => true,
            'judge-card' => true,
            'judge-cert' => true,
            'school-cert' => true,
            'school-results' => true,
            'results' => true,
        ],
        'backgrounds' => [
            'bannerBgUrl' => '',
            'cardLogoUrl' => '',
            'studentCardBgUrl' => '',
            'coachCardBgUrl' => '',
            'judgeCardBgUrl' => '',
            'organizerCardBgUrl' => '',
            'certBgUrl' => '',
        ],
        'schools' => [
            [
                'id' => 'sch-10112201',
                'schoolCode' => '10112201',
                'passwordHash' => $defaultHash,
                'name' => 'โรงเรียนสุรินทร์ธรรมวิทยาคม',
                'director' => 'นายสมชาย ใจดีมีธรรม',
                'phone' => '044-511-234',
                'subdistrict' => 'ในเมือง',
                'district' => 'เมืองสุรินทร์',
                'province' => 'สุรินทร์',
                'postalCode' => '32000',
            ],
            [
                'id' => 'sch-10112202',
                'schoolCode' => '10112202',
                'passwordHash' => $defaultHash,
                'name' => 'โรงเรียนศรีณรงค์พุทธอุปถัมภ์',
                'director' => 'นางสาววิภาดา รักสงบ',
                'phone' => '044-512-890',
                'subdistrict' => 'ระแงง',
                'district' => 'ศีขรภูมิ',
                'province' => 'สุรินทร์',
                'postalCode' => '32110',
            ],
            [
                'id' => 'sch-10112203',
                'schoolCode' => '10112203',
                'passwordHash' => $defaultHash,
                'name' => 'โรงเรียนปราสาทปัญญาคุณ',
                'director' => 'นายเกรียงไกร บุญญารักษ์',
                'phone' => '044-513-456',
                'subdistrict' => 'กังแอน',
                'district' => 'ปราสาท',
                'province' => 'สุรินทร์',
                'postalCode' => '32140',
            ],
        ],
        'judges' => [
            [
                'id' => 'jdg-1',
                'username' => 'judge1',
                'passwordHash' => $defaultHash,
                'name' => 'พระมหาสมปอง ปัญญาธโร',
                'position' => 'ประธานกรรมการตัดสิน',
                'competitionId' => 'comp-1',
                'level' => 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
                'photoUrl' => '',
                'qrToken' => generateJudgeQrToken(),
                'pinHash' => $defaultHash,
            ],
            [
                'id' => 'jdg-2',
                'username' => 'judge2',
                'passwordHash' => $defaultHash,
                'name' => 'ดร.กัญญาณี สุนทรธรรม',
                'position' => 'กรรมการตัดสิน',
                'competitionId' => 'comp-1',
                'level' => 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
                'photoUrl' => '',
                'qrToken' => generateJudgeQrToken(),
                'pinHash' => $defaultHash,
            ],
            [
                'id' => 'jdg-3',
                'username' => 'judge3',
                'passwordHash' => $defaultHash,
                'name' => 'อาจารย์ธนวัฒน์ ศรีสวัสดิ์',
                'position' => 'กรรมการตัดสิน',
                'competitionId' => 'comp-1',
                'level' => 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
                'photoUrl' => '',
                'qrToken' => generateJudgeQrToken(),
                'pinHash' => $defaultHash,
            ],
            [
                'id' => 'jdg-4',
                'username' => 'judge4',
                'passwordHash' => $defaultHash,
                'name' => 'นางสาวพิมพ์ชนก วรรณศิลป์',
                'position' => 'กรรมการตัดสิน',
                'competitionId' => 'comp-1',
                'level' => 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
                'photoUrl' => '',
                'qrToken' => generateJudgeQrToken(),
                'pinHash' => $defaultHash,
            ],
            [
                'id' => 'jdg-5',
                'username' => 'judge5',
                'passwordHash' => $defaultHash,
                'name' => 'ครูสุรศักดิ์ เสียงไพเราะ',
                'position' => 'ประธานกรรมการตัดสิน',
                'competitionId' => 'comp-3',
                'level' => 'มัธยมศึกษาตอนต้น (ม.1-ม.3)',
                'photoUrl' => '',
                'qrToken' => generateJudgeQrToken(),
                'pinHash' => $defaultHash,
            ],
        ],
        'schedules' => buildInitialSchedules(),
        'registrations' => [
            [
                'id' => 'reg-1',
                'schoolId' => 'sch-10112201',
                'competitionId' => 'comp-1',
                'level' => 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
                'students' => [
                    ['name' => 'ด.ช.ปวริศร์ เจริญสุข', 'photoUrl' => ''],
                ],
                'coaches' => [['name' => 'นายอดิศร มีเมตตา', 'photoUrl' => '']],
                'qualifyingSong' => '',
                'finalSong' => '',
            ],
            [
                'id' => 'reg-2',
                'schoolId' => 'sch-10112202',
                'competitionId' => 'comp-1',
                'level' => 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
                'students' => [
                    ['name' => 'ด.ญ.ณัฐนิชา งามสง่า', 'photoUrl' => ''],
                ],
                'coaches' => [['name' => 'นางนภาภรณ์ สอนดี', 'photoUrl' => '']],
                'qualifyingSong' => '',
                'finalSong' => '',
            ],
            [
                'id' => 'reg-3',
                'schoolId' => 'sch-10112203',
                'competitionId' => 'comp-1',
                'level' => 'ประถมศึกษาตอนปลาย (ป.4-ป.6)',
                'students' => [
                    ['name' => 'ด.ช.กิตติภพ พัฒนธรรม', 'photoUrl' => ''],
                ],
                'coaches' => [['name' => 'นายวัฒนา แสงธรรม', 'photoUrl' => '']],
                'qualifyingSong' => '',
                'finalSong' => '',
            ],
            [
                'id' => 'reg-4',
                'schoolId' => 'sch-10112201',
                'competitionId' => 'comp-3',
                'level' => 'มัธยมศึกษาตอนต้น (ม.1-ม.3)',
                'students' => [
                    ['name' => 'ด.ช.ธีรภัทร ขับขาน', 'photoUrl' => ''],
                ],
                'coaches' => [['name' => 'ครูสุเมธ ดนตรีไทย', 'photoUrl' => '']],
                'qualifyingSong' => 'วอนลมฝากข่าว (เพลงส่งเสริมคุณธรรม)',
                'finalSong' => 'จดหมายจากแนวหน้า / น้ำตาแม่',
            ],
            [
                'id' => 'reg-5',
                'schoolId' => 'sch-10112201',
                'competitionId' => 'comp-7',
                'level' => 'มัธยมศึกษาตอนปลาย (ม.4-ม.6)',
                'students' => [
                    ['name' => 'นายภูมิพัฒน์ ใฝ่รู้', 'photoUrl' => ''],
                    ['name' => 'นางสาวอารยา ปัญญาดี', 'photoUrl' => ''],
                ],
                'coaches' => [['name' => 'นางสมฤดี วิชาการ', 'photoUrl' => '']],
                'qualifyingSong' => '',
                'finalSong' => '',
            ],
            [
                'id' => 'reg-6',
                'schoolId' => 'sch-10112202',
                'competitionId' => 'comp-10',
                'level' => 'ไม่จำกัดระดับ',
                'students' => $altarStudents,
                'coaches' => [
                    ['name' => 'นายประเสริฐ ศิลป์ไทย', 'photoUrl' => ''],
                    ['name' => 'นางสาวดวงใจ พุทธศิลป์', 'photoUrl' => ''],
                ],
                'qualifyingSong' => '',
                'finalSong' => '',
            ],
        ],
        'scores' => [
            'reg-1' => ['jdg-1' => 92, 'jdg-2' => 90, 'jdg-3' => 89, 'jdg-4' => 93],
            'reg-2' => ['jdg-1' => 95, 'jdg-2' => 94, 'jdg-3' => 96, 'jdg-4' => 95],
        ],
        'scoreCriteriaDetails' => new stdClass(),
        'roundScores' => new stdClass(),
        'roundScoreCriteriaDetails' => new stdClass(),
        'checkIns' => new stdClass(),
        'evalMeta' => [
            'comp-1__ประถมศึกษาตอนปลาย (ป.4-ป.6)' => [
                'status' => 'completed',
                'approved' => true,
            ],
            'comp-3__มัธยมศึกษาตอนต้น (ม.1-ม.3)' => [
                'status' => 'judging',
                'approved' => false,
            ],
        ],
        'absentRegs' => new stdClass(),
        'recusedJudges' => new stdClass(),
        'tieBreakNotes' => new stdClass(),
        'trophyCheckIns' => new stdClass(),
        'visitorStats' => getDefaultVisitorStats(),
        'dharmaQuizConfigs' => new stdClass(),
        'dharmaQuizSheets' => new stdClass(),
        'competitionOrders' => new stdClass(),
        'customCriteriaByComp' => $criteriaMap,
        'managers' => [],
        'registrars' => [],
        'organizingCommittee' => [],
        'documents' => getDefaultDocuments(),
        'supportThreads' => [],
    ];
}

function phpClipSupportText(string $text, int $maxLen): string
{
    $clean = trim((string)preg_replace('/\s+/u', ' ', $text));
    if ($clean === '') {
        return '';
    }
    if (function_exists('mb_substr')) {
        return mb_substr($clean, 0, $maxLen, 'UTF-8');
    }
    return substr($clean, 0, $maxLen * 3);
}

function sanitizePhpSupportChatToken($raw): string
{
    $tok = is_string($raw) ? trim($raw) : '';
    return preg_match('/^[A-Za-z0-9_-]{16,80}$/', $tok) ? $tok : '';
}

function mergeSupportThreads($raw): array
{
    if (!is_array($raw)) {
        return [];
    }
    $validSenderRoles = ['guest', 'school', 'judge', 'manager', 'registrar', 'admin'];
    $validAccountRoles = ['school', 'judge', 'manager', 'registrar'];
    $out = [];
    foreach ($raw as $thr) {
        if (!is_array($thr)) {
            continue;
        }
        $id = trim((string)($thr['id'] ?? ''));
        $ownerKey = trim((string)($thr['ownerKey'] ?? ''));
        if ($id === '' || $ownerKey === '') {
            continue;
        }
        $senderRole = in_array((string)($thr['senderRole'] ?? ''), $validSenderRoles, true)
            ? (string)$thr['senderRole']
            : 'guest';
        $kind = (($thr['kind'] ?? 'general') === 'password_reset') ? 'password_reset' : 'general';
        $rawTarget = trim((string)($thr['targetRole'] ?? ''));
        $targetRole = in_array($rawTarget, $validAccountRoles, true) ? $rawTarget : '';
        $msgs = [];
        if (is_array($thr['messages'] ?? null)) {
            foreach ($thr['messages'] as $m) {
                if (!is_array($m)) {
                    continue;
                }
                $mId = trim((string)($m['id'] ?? ''));
                $mText = phpClipSupportText((string)($m['text'] ?? ''), 600);
                if ($mId === '' || $mText === '') {
                    continue;
                }
                $mRole = in_array((string)($m['senderRole'] ?? ''), $validSenderRoles, true)
                    ? (string)$m['senderRole']
                    : 'guest';
                $msgs[] = [
                    'id' => $mId,
                    'senderRole' => $mRole,
                    'senderName' => phpClipSupportText((string)($m['senderName'] ?? 'ผู้ติดต่อ'), 120) ?: 'ผู้ติดต่อ',
                    'text' => $mText,
                    'createdAt' => trim((string)($m['createdAt'] ?? gmdate('c'))),
                ];
            }
        }
        if (count($msgs) > 100) {
            $msgs = array_slice($msgs, -100);
        }
        $out[] = [
            'id' => $id,
            'ownerKey' => $ownerKey,
            'senderRole' => $senderRole,
            'senderName' => phpClipSupportText((string)($thr['senderName'] ?? 'ผู้ติดต่อ'), 120) ?: 'ผู้ติดต่อ',
            'senderMeta' => phpClipSupportText((string)($thr['senderMeta'] ?? ''), 160),
            'kind' => $kind,
            'targetRole' => $targetRole,
            'accountCode' => phpClipSupportText((string)($thr['accountCode'] ?? ''), 80),
            'contactPhone' => phpClipSupportText((string)($thr['contactPhone'] ?? ''), 40),
            'unreadByAdmin' => max(0, (int)($thr['unreadByAdmin'] ?? 0)),
            'unreadByUser' => max(0, (int)($thr['unreadByUser'] ?? 0)),
            'createdAt' => trim((string)($thr['createdAt'] ?? gmdate('c'))),
            'updatedAt' => trim((string)($thr['updatedAt'] ?? gmdate('c'))),
            'messages' => $msgs,
        ];
    }
    usort($out, static function (array $a, array $b): int {
        return strcmp((string)($b['updatedAt'] ?? ''), (string)($a['updatedAt'] ?? ''));
    });
    return array_slice($out, 0, 200);
}

function resolvePhpSupportChatIdentity(array $db, array $auth, string $rawChatToken = ''): array
{
    $role = (string)($auth['role'] ?? 'guest');
    if ($role === 'school' && !empty($auth['schoolId'])) {
        $sch = null;
        foreach (($db['schools'] ?? []) as $s) {
            if (($s['id'] ?? '') === $auth['schoolId']) {
                $sch = $s;
                break;
            }
        }
        return [
            'ownerKey' => 'school:' . (string)$auth['schoolId'],
            'senderRole' => 'school',
            'senderName' => (string)($sch['name'] ?? ($auth['displayName'] ?? 'โรงเรียน')),
            'senderMeta' => !empty($sch['schoolCode']) ? ('รหัสสถานศึกษา ' . (string)$sch['schoolCode']) : 'บัญชีโรงเรียน',
        ];
    }
    if ($role === 'judge' && !empty($auth['judgeId'])) {
        $jdg = null;
        foreach (($db['judges'] ?? []) as $j) {
            if (($j['id'] ?? '') === $auth['judgeId']) {
                $jdg = $j;
                break;
            }
        }
        return [
            'ownerKey' => 'judge:' . (string)$auth['judgeId'],
            'senderRole' => 'judge',
            'senderName' => (string)($jdg['name'] ?? ($auth['displayName'] ?? 'กรรมการตัดสิน')),
            'senderMeta' => (string)($jdg['position'] ?? 'กรรมการตัดสิน'),
        ];
    }
    if ($role === 'manager' && !empty($auth['userId'])) {
        $mgr = null;
        foreach (($db['managers'] ?? []) as $m) {
            if (($m['id'] ?? '') === $auth['userId']) {
                $mgr = $m;
                break;
            }
        }
        return [
            'ownerKey' => 'manager:' . (string)$auth['userId'],
            'senderRole' => 'manager',
            'senderName' => (string)($mgr['name'] ?? ($auth['displayName'] ?? 'ผู้จัดการแข่งขัน')),
            'senderMeta' => 'ผู้จัดการแข่งขัน',
        ];
    }
    if ($role === 'registrar' && !empty($auth['userId'])) {
        $regU = null;
        foreach (($db['registrars'] ?? []) as $r) {
            if (($r['id'] ?? '') === $auth['userId']) {
                $regU = $r;
                break;
            }
        }
        return [
            'ownerKey' => 'registrar:' . (string)$auth['userId'],
            'senderRole' => 'registrar',
            'senderName' => (string)($regU['name'] ?? ($auth['displayName'] ?? 'เจ้าหน้าที่ลงทะเบียน')),
            'senderMeta' => 'เจ้าหน้าที่ลงทะเบียน',
        ];
    }
    $tok = sanitizePhpSupportChatToken($rawChatToken);
    if ($tok !== '') {
        return [
            'ownerKey' => 'guest:' . $tok,
            'senderRole' => 'guest',
            'senderName' => 'ผู้เยี่ยมชม / ผู้ติดต่อ',
            'senderMeta' => 'ผู้ติดต่อทั่วไป',
        ];
    }
    return [
        'ownerKey' => '',
        'senderRole' => 'guest',
        'senderName' => 'ผู้เยี่ยมชม / ผู้ติดต่อ',
        'senderMeta' => 'ผู้ติดต่อทั่วไป',
    ];
}

function buildPhpSupportChatStateForCaller(array $db, array $auth, string $rawChatToken = ''): array
{
    $threads = mergeSupportThreads($db['supportThreads'] ?? []);
    if (($auth['role'] ?? 'guest') === 'admin') {
        $unreadAdmin = 0;
        foreach ($threads as $t) {
            $unreadAdmin += max(0, (int)($t['unreadByAdmin'] ?? 0));
        }
        return [
            'supportThreads' => $threads,
            'supportThread' => null,
            'supportChatUnreadAdmin' => $unreadAdmin,
            'supportChatUnreadUser' => 0,
        ];
    }
    $ident = resolvePhpSupportChatIdentity($db, $auth, $rawChatToken);
    $ownThread = null;
    if ($ident['ownerKey'] !== '') {
        foreach ($threads as $t) {
            if (($t['ownerKey'] ?? '') === $ident['ownerKey']) {
                $ownThread = $t;
                break;
            }
        }
    }
    return [
        'supportThreads' => [],
        'supportThread' => $ownThread,
        'supportChatUnreadAdmin' => 0,
        'supportChatUnreadUser' => $ownThread ? max(0, (int)($ownThread['unreadByUser'] ?? 0)) : 0,
    ];
}

function readJsonFileLocked(string $filePath)
{
    if (!file_exists($filePath)) {
        return null;
    }
    $fp = @fopen($filePath, 'rb');
    if (!$fp) {
        return null;
    }
    flock($fp, LOCK_SH);
    $raw = stream_get_contents($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    $decoded = json_decode((string)$raw, true);
    return is_array($decoded) ? $decoded : null;
}

function writeJsonFileAtomic(string $filePath, $data): bool
{
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    if ($json === false) {
        return false;
    }
    $tmpFile = $filePath . '.' . bin2hex(random_bytes(6)) . '.tmp';
    if (@file_put_contents($tmpFile, $json, LOCK_EX) === false) {
        return false;
    }
    if (!@rename($tmpFile, $filePath)) {
        @unlink($tmpFile);
        return false;
    }
    return true;
}

function generateJudgeQrToken(): string
{
    return rtrim(strtr(base64_encode(random_bytes(18)), '+/', '-_'), '=');
}

function getPhpStorageEngineName(?string $set = null): string
{
    static $engine = 'atomic-json';
    if ($set !== null) {
        $engine = $set;
    }
    return $engine;
}

function phpPdoBeginWriteTx(PDO $pdo): void
{
    $driver = (string)$pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    if ($driver === 'sqlite') {
        $pdo->exec('BEGIN IMMEDIATE');
    } else {
        $pdo->beginTransaction();
    }
}

function phpPdoCommitTx(PDO $pdo): void
{
    $driver = (string)$pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    if ($driver === 'sqlite') {
        $pdo->exec('COMMIT');
    } else {
        $pdo->commit();
    }
}

function phpPdoRollbackTx(PDO $pdo): void
{
    $driver = (string)$pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
    try {
        if ($driver === 'sqlite') {
            $pdo->exec('ROLLBACK');
        } elseif ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
    } catch (Throwable $e) {
        // Ignore rollback failure
    }
}

function getPhpPdoConnection(): ?PDO
{
    static $checked = false;
    static $pdo = null;
    if ($checked) {
        return $pdo;
    }
    $checked = true;

    if (!class_exists('PDO')) {
        getPhpStorageEngineName('atomic-json');
        return null;
    }

    ensureStorageDirs();

    $dsn = '';
    $user = '';
    $pass = '';
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_TIMEOUT => 15,
    ];

    $dbConfigFile = DATA_DIR . DIRECTORY_SEPARATOR . 'db_config.php';
    if (is_file($dbConfigFile)) {
        $cfg = @include $dbConfigFile;
        if (is_array($cfg) && !empty($cfg['dsn'])) {
            $dsn = (string)$cfg['dsn'];
            $user = (string)($cfg['username'] ?? '');
            $pass = (string)($cfg['password'] ?? '');
            if (is_array($cfg['options'] ?? null)) {
                $options = $cfg['options'] + $options;
            }
        }
    }

    if ($dsn === '') {
        $envDsn = getenv('MB_DB_DSN');
        if (is_string($envDsn) && trim($envDsn) !== '') {
            $dsn = trim($envDsn);
            $user = (string)(getenv('MB_DB_USER') ?: '');
            $pass = (string)(getenv('MB_DB_PASS') ?: '');
        }
    }

    if ($dsn === '' && in_array('sqlite', PDO::getAvailableDrivers(), true)) {
        $sqlitePath = DATA_DIR . DIRECTORY_SEPARATOR . 'app.sqlite';
        $dsn = 'sqlite:' . $sqlitePath;
    }

    if ($dsn === '') {
        getPhpStorageEngineName('atomic-json');
        return null;
    }

    try {
        $conn = new PDO($dsn, $user, $pass, $options);
        $driver = strtolower((string)$conn->getAttribute(PDO::ATTR_DRIVER_NAME));
        if ($driver === 'sqlite') {
            $conn->exec('PRAGMA journal_mode = WAL;');
            $conn->exec('PRAGMA synchronous = NORMAL;');
            $conn->exec('PRAGMA busy_timeout = 15000;');
            $conn->exec('PRAGMA temp_store = MEMORY;');
            $conn->exec('PRAGMA cache_size = -16000;');
            $conn->exec('PRAGMA mmap_size = 33554432;');
            $conn->exec(
                'CREATE TABLE IF NOT EXISTS kv_domains (
                    domain_key TEXT PRIMARY KEY,
                    json_value TEXT NOT NULL,
                    sha256 TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )'
            );
            $conn->exec(
                'CREATE TABLE IF NOT EXISTS dharma_claims (
                    registration_id TEXT PRIMARY KEY,
                    json_value TEXT NOT NULL,
                    expires_at INTEGER NOT NULL
                )'
            );
            $conn->exec('CREATE INDEX IF NOT EXISTS idx_dharma_claims_expires ON dharma_claims(expires_at)');
            getPhpStorageEngineName('sqlite-wal');
        } else {
            $conn->exec(
                'CREATE TABLE IF NOT EXISTS kv_domains (
                    domain_key VARCHAR(64) PRIMARY KEY,
                    json_value LONGTEXT NOT NULL,
                    sha256 CHAR(64) NOT NULL,
                    updated_at VARCHAR(40) NOT NULL
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
            );
            $conn->exec(
                'CREATE TABLE IF NOT EXISTS dharma_claims (
                    registration_id VARCHAR(128) PRIMARY KEY,
                    json_value LONGTEXT NOT NULL,
                    expires_at BIGINT NOT NULL,
                    INDEX idx_dharma_claims_expires (expires_at)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
            );
            getPhpStorageEngineName('pdo-' . $driver);
        }
        $pdo = $conn;
        return $pdo;
    } catch (Throwable $e) {
        getPhpStorageEngineName('atomic-json');
        return null;
    }
}

function getPhpStoreDomainKeys(): array
{
    return ['system', 'schools', 'judges', 'managers', 'registrars', 'schedules', 'registrations', 'scores', 'criteria'];
}

function buildPhpDomainPayloads(array $normalized): array
{
    $asObj = static function ($v) {
        return (is_array($v) && count($v) === 0) ? new stdClass() : $v;
    };

    $systemDoc = [
        'adminCredentials' => $normalized['adminCredentials'] ?? [],
        'registrationOpen' => (bool)($normalized['registrationOpen'] ?? true),
        'newsTicker' => mergeNewsTicker($normalized['newsTicker'] ?? null),
        'announcementBoard' => mergeAnnouncementBoard($normalized['announcementBoard'] ?? null),
        'eventConfig' => mergeEventConfig($normalized['eventConfig'] ?? null),
        'certNumberConfig' => mergeCertNumberConfig($normalized['certNumberConfig'] ?? null),
        'visitorStats' => mergeVisitorStats($normalized['visitorStats'] ?? null),
        'menuPermissions' => $asObj($normalized['menuPermissions'] ?? []),
        'backgrounds' => $asObj($normalized['backgrounds'] ?? []),
        'documents' => $asObj($normalized['documents'] ?? getDefaultDocuments()),
        'organizingCommittee' => array_values(is_array($normalized['organizingCommittee'] ?? null) ? $normalized['organizingCommittee'] : []),
        'supportThreads' => mergeSupportThreads($normalized['supportThreads'] ?? []),
    ];
    $scoresDoc = [
        'scores' => $asObj($normalized['scores'] ?? []),
        'scoreCriteriaDetails' => $asObj($normalized['scoreCriteriaDetails'] ?? []),
        'roundScores' => $asObj($normalized['roundScores'] ?? []),
        'roundScoreCriteriaDetails' => $asObj($normalized['roundScoreCriteriaDetails'] ?? []),
        'checkIns' => $asObj($normalized['checkIns'] ?? []),
        'evalMeta' => $asObj($normalized['evalMeta'] ?? []),
        'absentRegs' => $asObj($normalized['absentRegs'] ?? []),
        'recusedJudges' => $asObj($normalized['recusedJudges'] ?? []),
        'tieBreakNotes' => $asObj($normalized['tieBreakNotes'] ?? []),
        'trophyCheckIns' => $asObj($normalized['trophyCheckIns'] ?? []),
        'dharmaQuizConfigs' => $asObj($normalized['dharmaQuizConfigs'] ?? []),
        'dharmaQuizSheets' => $asObj($normalized['dharmaQuizSheets'] ?? []),
        'competitionOrders' => $asObj($normalized['competitionOrders'] ?? []),
    ];

    return [
        'system' => $systemDoc,
        'schools' => array_values((array)($normalized['schools'] ?? [])),
        'judges' => array_values((array)($normalized['judges'] ?? [])),
        'managers' => array_values((array)($normalized['managers'] ?? [])),
        'registrars' => array_values((array)($normalized['registrars'] ?? [])),
        'schedules' => $asObj($normalized['schedules'] ?? []),
        'registrations' => array_values((array)($normalized['registrations'] ?? [])),
        'scores' => $scoresDoc,
        'criteria' => $asObj($normalized['customCriteriaByComp'] ?? []),
    ];
}

function assemblePhpDbFromDomainMap(array $domainMap): array
{
    $sys = is_array($domainMap['system'] ?? null) ? $domainMap['system'] : [];
    $scoreBundle = is_array($domainMap['scores'] ?? null) ? $domainMap['scores'] : [];
    return [
        'adminCredentials' => $sys['adminCredentials'] ?? null,
        'registrationOpen' => $sys['registrationOpen'] ?? true,
        'newsTicker' => $sys['newsTicker'] ?? null,
        'announcementBoard' => $sys['announcementBoard'] ?? null,
        'eventConfig' => $sys['eventConfig'] ?? null,
        'certNumberConfig' => $sys['certNumberConfig'] ?? null,
        'visitorStats' => $sys['visitorStats'] ?? null,
        'menuPermissions' => $sys['menuPermissions'] ?? [],
        'backgrounds' => $sys['backgrounds'] ?? [],
        'documents' => $sys['documents'] ?? [],
        'schools' => is_array($domainMap['schools'] ?? null) ? $domainMap['schools'] : [],
        'judges' => is_array($domainMap['judges'] ?? null) ? $domainMap['judges'] : [],
        'managers' => is_array($domainMap['managers'] ?? null) ? $domainMap['managers'] : [],
        'registrars' => is_array($domainMap['registrars'] ?? null) ? $domainMap['registrars'] : [],
        'organizingCommittee' => is_array($sys['organizingCommittee'] ?? null) ? $sys['organizingCommittee'] : [],
        'schedules' => is_array($domainMap['schedules'] ?? null) ? $domainMap['schedules'] : [],
        'registrations' => is_array($domainMap['registrations'] ?? null) ? $domainMap['registrations'] : [],
        'scores' => is_array($scoreBundle['scores'] ?? null) ? $scoreBundle['scores'] : [],
        'scoreCriteriaDetails' => is_array($scoreBundle['scoreCriteriaDetails'] ?? null) ? $scoreBundle['scoreCriteriaDetails'] : [],
        'roundScores' => is_array($scoreBundle['roundScores'] ?? null) ? $scoreBundle['roundScores'] : [],
        'roundScoreCriteriaDetails' => is_array($scoreBundle['roundScoreCriteriaDetails'] ?? null) ? $scoreBundle['roundScoreCriteriaDetails'] : [],
        'checkIns' => is_array($scoreBundle['checkIns'] ?? null) ? $scoreBundle['checkIns'] : [],
        'evalMeta' => is_array($scoreBundle['evalMeta'] ?? null) ? $scoreBundle['evalMeta'] : [],
        'absentRegs' => is_array($scoreBundle['absentRegs'] ?? null) ? $scoreBundle['absentRegs'] : [],
        'recusedJudges' => is_array($scoreBundle['recusedJudges'] ?? null) ? $scoreBundle['recusedJudges'] : [],
        'tieBreakNotes' => is_array($scoreBundle['tieBreakNotes'] ?? null) ? $scoreBundle['tieBreakNotes'] : [],
        'trophyCheckIns' => is_array($scoreBundle['trophyCheckIns'] ?? null) ? $scoreBundle['trophyCheckIns'] : [],
        'dharmaQuizConfigs' => is_array($scoreBundle['dharmaQuizConfigs'] ?? null) ? $scoreBundle['dharmaQuizConfigs'] : [],
        'dharmaQuizSheets' => is_array($scoreBundle['dharmaQuizSheets'] ?? null) ? $scoreBundle['dharmaQuizSheets'] : [],
        'competitionOrders' => is_array($scoreBundle['competitionOrders'] ?? null) ? $scoreBundle['competitionOrders'] : [],
        'customCriteriaByComp' => is_array($domainMap['criteria'] ?? null) ? $domainMap['criteria'] : [],
        'supportThreads' => is_array($sys['supportThreads'] ?? null) ? $sys['supportThreads'] : [],
    ];
}

function hydrateDbShape(array $decoded, bool &$migrated = false): array
{
    $defaults = getDbDefaults();
    $decoded['schedules'] = array_merge($defaults['schedules'], is_array($decoded['schedules'] ?? null) ? $decoded['schedules'] : []);
    foreach ($decoded['schedules'] as $sKey => &$sItem) {
        if (is_array($sItem) && isset($sItem['notes']) && trim((string)$sItem['notes']) === 'รายงานตัวก่อนเวลาแข่งขัน 30 นาที') {
            $sItem['notes'] = 'รายงานตัวก่อนเวลาแข่งขัน 20 นาที';
            $migrated = true;
        }
    }
    unset($sItem);
    $decoded['menuPermissions'] = array_merge($defaults['menuPermissions'], is_array($decoded['menuPermissions'] ?? null) ? $decoded['menuPermissions'] : []);
    $decoded['backgrounds'] = array_merge($defaults['backgrounds'], is_array($decoded['backgrounds'] ?? null) ? $decoded['backgrounds'] : []);
    $decoded['documents'] = mergeDocumentsMap(is_array($decoded['documents'] ?? null) ? $decoded['documents'] : []);
    $decoded['newsTicker'] = mergeNewsTicker($decoded['newsTicker'] ?? null);
    $decoded['announcementBoard'] = mergeAnnouncementBoard($decoded['announcementBoard'] ?? null);
    $decoded['eventConfig'] = mergeEventConfig($decoded['eventConfig'] ?? null);
    $decoded['certNumberConfig'] = mergeCertNumberConfig($decoded['certNumberConfig'] ?? null);
    $decoded['visitorStats'] = mergeVisitorStats($decoded['visitorStats'] ?? null);
    $decoded['trophyCheckIns'] = mergeTrophyCheckIns($decoded['trophyCheckIns'] ?? null);
    if (!isset($decoded['registrationOpen'])) {
        $decoded['registrationOpen'] = true;
    } else {
        $decoded['registrationOpen'] = (bool)$decoded['registrationOpen'];
    }
    foreach (['schools', 'judges', 'managers', 'registrars', 'organizingCommittee', 'registrations'] as $arrKey) {
        if (!isset($decoded[$arrKey]) || !is_array($decoded[$arrKey])) {
            $decoded[$arrKey] = $defaults[$arrKey];
        }
    }
    foreach ($decoded['judges'] as &$jdg) {
        if (!is_array($jdg)) {
            continue;
        }
        $qt = (string)($jdg['qrToken'] ?? '');
        if ($qt === '' || !preg_match('/^[A-Za-z0-9_-]{12,128}$/', $qt)) {
            $jdg['qrToken'] = generateJudgeQrToken();
            $migrated = true;
        }
        if (empty($jdg['pinHash']) || !is_string($jdg['pinHash'])) {
            $jdg['pinHash'] = password_hash('1234', PASSWORD_DEFAULT);
            $migrated = true;
        }
    }
    unset($jdg);
    foreach (['scores', 'scoreCriteriaDetails', 'roundScores', 'roundScoreCriteriaDetails', 'checkIns', 'evalMeta', 'absentRegs', 'recusedJudges', 'tieBreakNotes', 'trophyCheckIns', 'dharmaQuizConfigs', 'dharmaQuizSheets', 'competitionOrders', 'customCriteriaByComp'] as $objKey) {
        if (!isset($decoded[$objKey]) || !is_array($decoded[$objKey])) {
            $decoded[$objKey] = $defaults[$objKey];
        }
    }
    $decoded['competitionOrders'] = normalizeCompetitionOrdersMap($decoded['competitionOrders'] ?? []);
    if (empty($decoded['adminCredentials']) || !is_array($decoded['adminCredentials'])) {
        $decoded['adminCredentials'] = [
            'username' => 'admin',
            'passwordHash' => password_hash('admin258456', PASSWORD_DEFAULT),
            'displayName' => 'ผู้ดูแลระบบ',
        ];
    }
    $decoded['supportThreads'] = mergeSupportThreads($decoded['supportThreads'] ?? []);
    return $decoded;
}

function loadDb(): array
{
    ensureStorageDirs();
    $store = getStoreFiles();
    $pdo = getPhpPdoConnection();

    if ($pdo instanceof PDO) {
        try {
            $stmt = $pdo->query('SELECT domain_key, json_value, sha256 FROM kv_domains');
            $rows = $stmt ? $stmt->fetchAll() : [];
            if (is_array($rows) && count($rows) > 0) {
                $domainMap = [];
                $GLOBALS['__phpDomainHashes'] = [];
                foreach ($rows as $row) {
                    $k = (string)($row['domain_key'] ?? '');
                    $rawJson = (string)($row['json_value'] ?? '');
                    if ($k === '' || $rawJson === '') {
                        continue;
                    }
                    $decoded = json_decode($rawJson, true);
                    if (is_array($decoded)) {
                        $domainMap[$k] = $decoded;
                        $GLOBALS['__phpDomainHashes'][$k] = (string)($row['sha256'] ?? hash('sha256', $rawJson));
                    }
                }
                if (isset($domainMap['system'])) {
                    $combined = assemblePhpDbFromDomainMap($domainMap);
                    $migrated = false;
                    $hydrated = hydrateDbShape($combined, $migrated);
                    if ($migrated) {
                        saveDb($hydrated);
                    }
                    return $hydrated;
                }
            }
        } catch (Throwable $e) {
            // Fall through to legacy JSON migration / fallback
        }
    }

    // Load from modular JSON files if present (and migrate automatically into PDO SQLite/MySQL)
    if (file_exists($store['system'])) {
        $domainMap = [];
        $GLOBALS['__phpDomainHashes'] = [];
        foreach (getPhpStoreDomainKeys() as $k) {
            $data = readJsonFileLocked($store[$k]);
            if (is_array($data)) {
                $domainMap[$k] = $data;
            }
        }
        $combined = assemblePhpDbFromDomainMap($domainMap);
        $migrated = false;
        $hydrated = hydrateDbShape($combined, $migrated);
        if ($pdo instanceof PDO || $migrated) {
            saveDb($hydrated);
        } else {
            // Seed hashes so unchanged domains aren't rewritten later
            $normalized = normalizeJsonMaps($hydrated);
            foreach (buildPhpDomainPayloads($normalized) as $dk => $payload) {
                $raw = json_encode($payload, JSON_UNESCAPED_UNICODE);
                if ($raw !== false) {
                    $GLOBALS['__phpDomainHashes'][$dk] = hash('sha256', $raw);
                }
            }
        }
        return $hydrated;
    }

    // Migrate cleanly from legacy single db.json if present
    if (file_exists(DB_FILE)) {
        $legacy = readJsonFileLocked(DB_FILE);
        if (is_array($legacy)) {
            $hydrated = hydrateDbShape($legacy);
            saveDb($hydrated);
            return $hydrated;
        }
    }

    // First run initialization
    $initial = createInitialDb();
    saveDb($initial);
    return json_decode(json_encode($initial, JSON_UNESCAPED_UNICODE), true);
}

function normalizeJsonMaps(array $db): array
{
    $mapKeys = ['schedules', 'menuPermissions', 'backgrounds', 'documents', 'scores', 'scoreCriteriaDetails', 'roundScores', 'roundScoreCriteriaDetails', 'checkIns', 'evalMeta', 'absentRegs', 'recusedJudges', 'tieBreakNotes', 'trophyCheckIns', 'dharmaQuizConfigs', 'dharmaQuizSheets', 'competitionOrders', 'customCriteriaByComp'];
    foreach ($mapKeys as $k) {
        if (!isset($db[$k]) || (is_array($db[$k]) && count($db[$k]) === 0)) {
            $db[$k] = new stdClass();
        }
    }
    return $db;
}

function saveDb(array $db): bool
{
    ensureStorageDirs();
    $normalized = normalizeJsonMaps($db);
    $payloads = buildPhpDomainPayloads($normalized);
    $prevHashes = is_array($GLOBALS['__phpDomainHashes'] ?? null) ? $GLOBALS['__phpDomainHashes'] : [];

    $pending = [];
    foreach ($payloads as $domainKey => $payload) {
        $raw = json_encode($payload, JSON_UNESCAPED_UNICODE);
        if ($raw === false) {
            return false;
        }
        $hash = hash('sha256', $raw);
        if (($prevHashes[$domainKey] ?? '') === $hash) {
            continue;
        }
        $pending[$domainKey] = ['raw' => $raw, 'hash' => $hash, 'payload' => $payload];
    }

    if (count($pending) === 0) {
        return true;
    }

    $pdo = getPhpPdoConnection();
    if ($pdo instanceof PDO) {
        $driver = strtolower((string)$pdo->getAttribute(PDO::ATTR_DRIVER_NAME));
        $nowIso = gmdate('c');
        $sql = ($driver === 'mysql')
            ? 'INSERT INTO kv_domains (domain_key, json_value, sha256, updated_at) VALUES (?, ?, ?, ?)
               ON DUPLICATE KEY UPDATE json_value = VALUES(json_value), sha256 = VALUES(sha256), updated_at = VALUES(updated_at)'
            : 'INSERT INTO kv_domains (domain_key, json_value, sha256, updated_at) VALUES (?, ?, ?, ?)
               ON CONFLICT(domain_key) DO UPDATE SET json_value = excluded.json_value, sha256 = excluded.sha256, updated_at = excluded.updated_at';
        try {
            phpPdoBeginWriteTx($pdo);
            $stmt = $pdo->prepare($sql);
            foreach ($pending as $domainKey => $item) {
                $stmt->execute([$domainKey, $item['raw'], $item['hash'], $nowIso]);
            }
            phpPdoCommitTx($pdo);
            foreach ($pending as $domainKey => $item) {
                $GLOBALS['__phpDomainHashes'][$domainKey] = $item['hash'];
            }
            return true;
        } catch (Throwable $e) {
            phpPdoRollbackTx($pdo);
            return false;
        }
    }

    // Fallback: atomic modular JSON writes (only changed domains)
    $store = getStoreFiles();
    foreach ($pending as $domainKey => $item) {
        if (!isset($store[$domainKey])) {
            continue;
        }
        if (!writeJsonFileAtomic($store[$domainKey], $item['payload'])) {
            return false;
        }
        $GLOBALS['__phpDomainHashes'][$domainKey] = $item['hash'];
    }
    return true;
}

function getStorageStats(array $db): array
{
    $categories = [];
    $totalFiles = 0;
    $totalBytes = 0;
    foreach (UPLOAD_CATEGORIES as $cat) {
        $dir = UPLOADS_DIR . DIRECTORY_SEPARATOR . $cat;
        $count = 0;
        $bytes = 0;
        if (is_dir($dir)) {
            $items = @scandir($dir);
            if (is_array($items)) {
                foreach ($items as $item) {
                    if ($item === '.' || $item === '..' || $item === '.htaccess') {
                        continue;
                    }
                    $full = $dir . DIRECTORY_SEPARATOR . $item;
                    if (is_file($full)) {
                        $count++;
                        $sz = (int)@filesize($full);
                        $bytes += $sz;
                    }
                }
            }
        }
        $categories[$cat] = ['files' => $count, 'bytes' => $bytes];
        $totalFiles += $count;
        $totalBytes += $bytes;
    }

    // Include any legacy root uploads
    $rootItems = @scandir(UPLOADS_DIR);
    if (is_array($rootItems)) {
        foreach ($rootItems as $item) {
            if ($item === '.' || $item === '..' || $item === '.htaccess' || in_array($item, UPLOAD_CATEGORIES, true)) {
                continue;
            }
            $full = UPLOADS_DIR . DIRECTORY_SEPARATOR . $item;
            if (is_file($full)) {
                $totalFiles++;
                $totalBytes += (int)@filesize($full);
            }
        }
    }

    getPhpPdoConnection();

    return [
        'engine' => getPhpStorageEngineName(),
        'totalUploadFiles' => $totalFiles,
        'totalUploadBytes' => $totalBytes,
        'categories' => $categories,
        'collections' => [
            'schools' => count($db['schools'] ?? []),
            'judges' => count($db['judges'] ?? []),
            'managers' => count($db['managers'] ?? []),
            'registrars' => count($db['registrars'] ?? []),
            'registrations' => count($db['registrations'] ?? []),
            'schedules' => is_array($db['schedules'] ?? null) ? count($db['schedules']) : 0,
            'scores' => is_array($db['scores'] ?? null) ? count($db['scores']) : 0,
        ],
    ];
}

function startAppSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    ensureStorageDirs();
    $sessionDir = DATA_DIR . DIRECTORY_SEPARATOR . 'sessions';
    if (!is_dir($sessionDir)) {
        @mkdir($sessionDir, 0755, true);
    }
    if (is_dir($sessionDir) && is_writable($sessionDir)) {
        @session_save_path($sessionDir);
    }

    $gcLifetime = 43200; // 12 hours server-side GC while browser stays open
    @ini_set('session.gc_maxlifetime', (string)$gcLifetime);
    @ini_set('session.cookie_lifetime', '0');

    $proto = strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || strpos($proto, 'https') !== false
        || (($_SERVER['HTTP_X_FORWARDED_SSL'] ?? '') === 'on');

    if (PHP_VERSION_ID >= 70300) {
        @session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure' => $isHttps,
        ]);
    } else {
        @session_set_cookie_params(0, '/', '', $isHttps, true);
    }
    @session_start();

    if (session_id() !== '') {
        if (PHP_VERSION_ID >= 70300) {
            @setcookie(session_name(), session_id(), [
                'expires' => 0,
                'path' => '/',
                'httponly' => true,
                'samesite' => 'Lax',
                'secure' => $isHttps,
            ]);
        } else {
            @setcookie(session_name(), session_id(), 0, '/', '', $isHttps, true);
        }
    }

    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    if (!isset($_SESSION['auth']) || !is_array($_SESSION['auth'])) {
        $_SESSION['auth'] = [
            'role' => 'guest',
            'userId' => null,
            'displayName' => 'ผู้เยี่ยมชมทั่วไป',
            'schoolId' => null,
            'judgeId' => null,
        ];
    }
}

function sanitizeSchoolForClient(array $school, bool $isAdmin): array
{
    $out = [
        'id' => (string)($school['id'] ?? ''),
        'schoolCode' => (string)($school['schoolCode'] ?? ''),
        'name' => (string)($school['name'] ?? ''),
        'director' => (string)($school['director'] ?? ''),
        'phone' => (string)($school['phone'] ?? ''),
        'subdistrict' => (string)($school['subdistrict'] ?? ''),
        'district' => (string)($school['district'] ?? ''),
        'province' => (string)($school['province'] ?? ''),
        'postalCode' => (string)($school['postalCode'] ?? ''),
    ];
    if ($isAdmin && isset($school['plainHint'])) {
        $out['plainHint'] = (string)$school['plainHint'];
    }
    return $out;
}

function sanitizeJudgeForClient(array $judge, string $role, ?string $currentJudgeId, ?array $activeMap = null): array
{
    $id = (string)($judge['id'] ?? '');
    $canViewOwnQr = ($role === 'admin' || ($role === 'judge' && $currentJudgeId === $id));
    $out = [
        'id' => $id,
        'username' => (string)($judge['username'] ?? ''),
        'name' => (string)($judge['name'] ?? ''),
        'phone' => $canViewOwnQr ? (string)($judge['phone'] ?? '') : '',
        'position' => (string)($judge['position'] ?? 'กรรมการตัดสิน'),
        'competitionId' => (string)($judge['competitionId'] ?? 'comp-1'),
        'level' => (string)($judge['level'] ?? ''),
        'photoUrl' => (string)($judge['photoUrl'] ?? ''),
        'schoolId' => (string)($judge['schoolId'] ?? ''),
        'qrToken' => $canViewOwnQr ? (string)($judge['qrToken'] ?? '') : '',
        'hasPin' => !empty($judge['pinHash']),
    ];
    if ($canViewOwnQr) {
        $out['canPrintCard'] = true;
    }
    $canViewActivity = ($role === 'admin' || $role === 'manager' || ($role === 'judge' && $currentJudgeId === $id));
    if ($canViewActivity) {
        $activeTs = ($activeMap !== null && isset($activeMap[$id]) && is_numeric($activeMap[$id]))
            ? (int)$activeMap[$id]
            : null;
        $storedSeen = (string)($judge['lastSeenAt'] ?? '');
        $storedSeenTs = $storedSeen !== '' ? @strtotime($storedSeen) : false;
        if ($activeTs !== null && ($storedSeenTs === false || $activeTs >= $storedSeenTs)) {
            $seenTs = $activeTs;
            $lastSeen = gmdate('c', $activeTs);
        } else {
            $seenTs = $storedSeenTs;
            $lastSeen = $storedSeen;
        }
        $out['lastLoginAt'] = (string)($judge['lastLoginAt'] ?? '');
        $out['lastLoginMethod'] = (string)($judge['lastLoginMethod'] ?? '');
        $out['loginCount'] = (int)($judge['loginCount'] ?? 0);
        $out['lastSeenAt'] = $lastSeen;
        $out['isOnline'] = ($seenTs !== false && (time() - $seenTs) <= 300);
    }
    return $out;
}

function sanitizeManagerForClient(array $mgr): array
{
    return [
        'id' => (string)($mgr['id'] ?? ''),
        'username' => (string)($mgr['username'] ?? ''),
        'name' => (string)($mgr['name'] ?? ''),
        'phone' => (string)($mgr['phone'] ?? ''),
    ];
}

function sanitizeRegistrarForClient(array $reg): array
{
    return [
        'id' => (string)($reg['id'] ?? ''),
        'username' => (string)($reg['username'] ?? ''),
        'name' => (string)($reg['name'] ?? ''),
        'phone' => (string)($reg['phone'] ?? ''),
    ];
}

function buildClientPayload(array $db, array $auth, string $rawChatToken = ''): array
{
    $role = (string)($auth['role'] ?? 'guest');
    if ($rawChatToken === '') {
        $rawChatToken = (string)($_SERVER['HTTP_X_CHAT_TOKEN'] ?? ($_GET['chatToken'] ?? ''));
    }
    $currentSchoolId = $auth['schoolId'] ?? null;
    $currentJudgeId = $auth['judgeId'] ?? null;
    $currentUserId = $auth['userId'] ?? null;

    // Verify persisted session still maps to an active record
    if ($role === 'school') {
        $found = null;
        foreach ($db['schools'] as $sch) {
            if (($sch['id'] ?? '') === $currentSchoolId) {
                $found = $sch;
                break;
            }
        }
        if (!$found) {
            $auth = ['role' => 'guest', 'userId' => null, 'displayName' => 'ผู้เยี่ยมชมทั่วไป', 'schoolId' => null, 'judgeId' => null];
            $role = 'guest';
        } else {
            $auth['displayName'] = (string)$found['name'];
        }
    } elseif ($role === 'judge') {
        $found = null;
        foreach ($db['judges'] as $jdg) {
            if (($jdg['id'] ?? '') === $currentJudgeId) {
                $found = $jdg;
                break;
            }
        }
        if (!$found) {
            $auth = ['role' => 'guest', 'userId' => null, 'displayName' => 'ผู้เยี่ยมชมทั่วไป', 'schoolId' => null, 'judgeId' => null];
            $role = 'guest';
        } else {
            $auth['displayName'] = (string)$found['name'];
            if (!empty($currentJudgeId)) {
                touchPhpJudgePresence((string)$currentJudgeId);
            }
        }
    } elseif ($role === 'manager') {
        $found = null;
        foreach (($db['managers'] ?? []) as $mgr) {
            if (($mgr['id'] ?? '') === $currentUserId) {
                $found = $mgr;
                break;
            }
        }
        if (!$found) {
            $auth = ['role' => 'guest', 'userId' => null, 'displayName' => 'ผู้เยี่ยมชมทั่วไป', 'schoolId' => null, 'judgeId' => null];
            $role = 'guest';
        } else {
            $auth['displayName'] = (string)$found['name'];
        }
    } elseif ($role === 'registrar') {
        $found = null;
        foreach (($db['registrars'] ?? []) as $regUser) {
            if (($regUser['id'] ?? '') === $currentUserId) {
                $found = $regUser;
                break;
            }
        }
        if (!$found) {
            $auth = ['role' => 'guest', 'userId' => null, 'displayName' => 'ผู้เยี่ยมชมทั่วไป', 'schoolId' => null, 'judgeId' => null];
            $role = 'guest';
        } else {
            $auth['displayName'] = (string)$found['name'];
        }
    } elseif ($role === 'admin') {
        $auth['displayName'] = (string)($db['adminCredentials']['displayName'] ?? 'ผู้ดูแลระบบ');
    }

    $schoolsOut = [];
    foreach ($db['schools'] as $sch) {
        $schoolsOut[] = sanitizeSchoolForClient($sch, $role === 'admin');
    }

    $judgeActiveMap = ($role === 'admin' || $role === 'manager' || $role === 'judge')
        ? getPhpJudgeActiveMap()
        : null;
    $judgesOut = [];
    foreach ($db['judges'] as $jdg) {
        $judgesOut[] = sanitizeJudgeForClient($jdg, $role, $currentJudgeId, $judgeActiveMap);
    }

    $managersOut = [];
    $registrarsOut = [];
    if ($role === 'admin') {
        foreach (($db['managers'] ?? []) as $mgr) {
            $managersOut[] = sanitizeManagerForClient($mgr);
        }
        foreach (($db['registrars'] ?? []) as $regUser) {
            $registrarsOut[] = sanitizeRegistrarForClient($regUser);
        }
    }

    $asObj = static function ($v) {
        return (is_array($v) && count($v) === 0) ? new stdClass() : $v;
    };

    return [
        'csrfToken' => (string)($_SESSION['csrf_token'] ?? ''),
        'authSession' => $auth,
        'competitions' => getCompetitions(),
        'eventMeta' => (static function () use ($db) {
            $ec = mergeEventConfig($db['eventConfig'] ?? null);
            return [
                'dateTh' => $ec['eventDateLabel'],
                'titleTh' => $ec['eventTitle'],
                'venueTh' => $ec['venueLabel'],
            ];
        })(),
        'eventConfig' => mergeEventConfig($db['eventConfig'] ?? null),
        'adminProfile' => [
            'username' => $role === 'admin' ? (string)($db['adminCredentials']['username'] ?? 'admin') : '',
            'displayName' => (string)($db['adminCredentials']['displayName'] ?? 'ผู้ดูแลระบบ'),
        ],
        'registrationOpen' => (bool)($db['registrationOpen'] ?? true),
        'newsTicker' => mergeNewsTicker($db['newsTicker'] ?? null),
        'announcementBoard' => (static function () use ($db, $role) {
            $board = mergeAnnouncementBoard($db['announcementBoard'] ?? null);
            if ($role === 'admin') {
                return $board;
            }
            if (empty($board['enabled'])) {
                return ['enabled' => false, 'items' => []];
            }
            $visibleItems = [];
            foreach ($board['items'] as $it) {
                if (!empty($it['visible'])) {
                    $visibleItems[] = $it;
                }
            }
            return [
                'enabled' => true,
                'items' => $visibleItems,
            ];
        })(),
        'certNumberConfig' => mergeCertNumberConfig($db['certNumberConfig'] ?? null),
        'menuPermissions' => $asObj($db['menuPermissions'] ?? []),
        'backgrounds' => $asObj($db['backgrounds'] ?? []),
        'documents' => (static function () use ($db, $role) {
            $merged = mergeDocumentsMap(is_array($db['documents'] ?? null) ? $db['documents'] : []);
            if ($role === 'admin') {
                return $merged;
            }
            foreach (DOCUMENT_KEYS as $dk) {
                if (isset($merged[$dk]) && empty($merged[$dk]['visible'])) {
                    $merged[$dk] = [
                        'key' => $dk,
                        'title' => $merged[$dk]['title'],
                        'fileUrl' => '',
                        'fileName' => '',
                        'mimeType' => '',
                        'fileSize' => 0,
                        'updatedAt' => '',
                        'visible' => false,
                        'downloadCount' => 0,
                        'previewCount' => 0,
                    ];
                }
            }
            return $merged;
        })(),
        'schools' => $schoolsOut,
        'judges' => $judgesOut,
        'managers' => $managersOut,
        'registrars' => $registrarsOut,
        'organizingCommittee' => ($role === 'admin' || $role === 'manager')
            ? array_values(is_array($db['organizingCommittee'] ?? null) ? $db['organizingCommittee'] : [])
            : [],
        'schedules' => $asObj($db['schedules'] ?? []),
        'registrations' => $db['registrations'],
        'scores' => $asObj($db['scores'] ?? []),
        'scoreCriteriaDetails' => $asObj($db['scoreCriteriaDetails'] ?? []),
        'roundScores' => $asObj($db['roundScores'] ?? []),
        'roundScoreCriteriaDetails' => $asObj($db['roundScoreCriteriaDetails'] ?? []),
        'checkIns' => $asObj($db['checkIns'] ?? []),
        'trophyCheckIns' => $asObj($db['trophyCheckIns'] ?? []),
        'visitorStats' => getPhpVisitorClientStats($db),
        'evalMeta' => $asObj($db['evalMeta'] ?? []),
        'absentRegs' => $asObj($db['absentRegs'] ?? []),
        'recusedJudges' => $asObj($db['recusedJudges'] ?? []),
        'tieBreakNotes' => $asObj($db['tieBreakNotes'] ?? []),
        'dharmaQuizConfigs' => (static function () use ($db, $role, $currentJudgeId, $asObj) {
            $isDharmaGrader = ($role === 'admin' || $role === 'manager');
            if (!$isDharmaGrader && $role === 'judge' && $currentJudgeId) {
                foreach (($db['judges'] ?? []) as $j) {
                    if (($j['id'] ?? '') === $currentJudgeId && ($j['competitionId'] ?? '') === 'comp-7') {
                        $isDharmaGrader = true;
                        break;
                    }
                }
            }
            $rawCfgs = is_array($db['dharmaQuizConfigs'] ?? null) ? $db['dharmaQuizConfigs'] : [];
            if ($isDharmaGrader) {
                return $asObj($rawCfgs);
            }
            $safeConfigs = [];
            foreach ($rawCfgs as $k => $cfg) {
                if (!is_array($cfg)) {
                    continue;
                }
                $keyArr = is_array($cfg['answerKey'] ?? null) ? $cfg['answerKey'] : [];
                $keyCount = 0;
                foreach ($keyArr as $ans) {
                    if (trim((string)$ans) !== '') {
                        $keyCount++;
                    }
                }
                $safeConfigs[$k] = [
                    'questionCount' => (int)($cfg['questionCount'] ?? 50),
                    'pointsPerQuestion' => (float)($cfg['pointsPerQuestion'] ?? 2),
                    'choiceStyle' => (($cfg['choiceStyle'] ?? 'thai') === 'num') ? 'num' : 'thai',
                    'answerKey' => [],
                    'answerKeyConfiguredCount' => $keyCount,
                    'updatedAt' => (string)($cfg['updatedAt'] ?? ''),
                    'updatedBy' => (string)($cfg['updatedBy'] ?? ''),
                ];
            }
            return $asObj($safeConfigs);
        })(),
        'dharmaQuizSheets' => (static function () use ($db, $role, $currentJudgeId, $asObj) {
            $isDharmaGrader = ($role === 'admin' || $role === 'manager');
            if (!$isDharmaGrader && $role === 'judge' && $currentJudgeId) {
                foreach (($db['judges'] ?? []) as $j) {
                    if (($j['id'] ?? '') === $currentJudgeId && ($j['competitionId'] ?? '') === 'comp-7') {
                        $isDharmaGrader = true;
                        break;
                    }
                }
            }
            return $isDharmaGrader ? $asObj($db['dharmaQuizSheets'] ?? []) : new stdClass();
        })(),
        'dharmaQuizClaims' => (static function () use ($db, $role, $currentJudgeId, $asObj) {
            $isDharmaGrader = ($role === 'admin' || $role === 'manager');
            if (!$isDharmaGrader && $role === 'judge' && $currentJudgeId) {
                foreach (($db['judges'] ?? []) as $j) {
                    if (($j['id'] ?? '') === $currentJudgeId && ($j['competitionId'] ?? '') === 'comp-7') {
                        $isDharmaGrader = true;
                        break;
                    }
                }
            }
            return $isDharmaGrader ? $asObj(loadPhpDharmaClaims()) : new stdClass();
        })(),
        'competitionOrders' => $asObj($db['competitionOrders'] ?? []),
        'customCriteriaByComp' => $asObj($db['customCriteriaByComp'] ?? []),
        'storageStats' => $role === 'admin' ? getStorageStats($db) : null,
        'isDefaultAdminPassword' => ($role === 'admin')
            ? password_verify('admin258456', (string)($db['adminCredentials']['passwordHash'] ?? ''))
            : false,
    ] + buildPhpSupportChatStateForCaller($db, $auth, $rawChatToken);
}

function getPhpDharmaClaimsTtlMs(): int
{
    return 90000;
}

function prunePhpDharmaClaimsMap(array $raw, ?int $nowMs = null): array
{
    $now = $nowMs ?? (int)round(microtime(true) * 1000);
    $out = [];
    foreach ($raw as $regId => $item) {
        if (!is_array($item)) {
            continue;
        }
        $rId = trim((string)($item['registrationId'] ?? $regId));
        $actorId = trim((string)($item['actorId'] ?? ''));
        $expiresAt = (int)($item['expiresAt'] ?? 0);
        if ($rId === '' || $actorId === '' || $expiresAt <= $now) {
            continue;
        }
        $modeRaw = (string)($item['mode'] ?? 'sheet');
        $mode = ($modeRaw === 'scan') ? 'scan' : (($modeRaw === 'manual') ? 'manual' : 'sheet');
        $out[$rId] = [
            'registrationId' => $rId,
            'actorId' => $actorId,
            'judgeId' => trim((string)($item['judgeId'] ?? '')),
            'judgeName' => trim((string)($item['judgeName'] ?? 'กรรมการตัดสิน')),
            'mode' => $mode,
            'claimedAt' => trim((string)($item['claimedAt'] ?? gmdate('c'))),
            'updatedAt' => trim((string)($item['updatedAt'] ?? gmdate('c'))),
            'expiresAt' => $expiresAt,
        ];
    }
    return $out;
}

function withLockedPhpDharmaClaims(callable $fn)
{
    $pdo = getPhpPdoConnection();
    if ($pdo instanceof PDO) {
        $driver = strtolower((string)$pdo->getAttribute(PDO::ATTR_DRIVER_NAME));
        $nowMs = (int)round(microtime(true) * 1000);
        try {
            phpPdoBeginWriteTx($pdo);
            $purgeStmt = $pdo->prepare('DELETE FROM dharma_claims WHERE expires_at <= ?');
            $purgeStmt->execute([$nowMs]);

            $selectStmt = $pdo->prepare('SELECT registration_id, json_value FROM dharma_claims WHERE expires_at > ?');
            $selectStmt->execute([$nowMs]);
            $rows = $selectStmt->fetchAll();
            $rawMap = [];
            foreach ($rows as $row) {
                $rid = (string)($row['registration_id'] ?? '');
                $decoded = json_decode((string)($row['json_value'] ?? ''), true);
                if ($rid !== '' && is_array($decoded)) {
                    $rawMap[$rid] = $decoded;
                }
            }

            $claims = prunePhpDharmaClaimsMap($rawMap, $nowMs);
            $beforeIds = array_keys($claims);
            $shouldSave = false;
            $result = $fn($claims, $shouldSave);

            if ($shouldSave) {
                $claims = prunePhpDharmaClaimsMap($claims);
                $upsertSql = ($driver === 'mysql')
                    ? 'INSERT INTO dharma_claims (registration_id, json_value, expires_at) VALUES (?, ?, ?)
                       ON DUPLICATE KEY UPDATE json_value = VALUES(json_value), expires_at = VALUES(expires_at)'
                    : 'INSERT INTO dharma_claims (registration_id, json_value, expires_at) VALUES (?, ?, ?)
                       ON CONFLICT(registration_id) DO UPDATE SET json_value = excluded.json_value, expires_at = excluded.expires_at';
                $upsertStmt = $pdo->prepare($upsertSql);
                $delStmt = $pdo->prepare('DELETE FROM dharma_claims WHERE registration_id = ?');

                foreach ($beforeIds as $oldId) {
                    if (!isset($claims[$oldId])) {
                        $delStmt->execute([$oldId]);
                    }
                }
                foreach ($claims as $rid => $claimItem) {
                    $json = json_encode($claimItem, JSON_UNESCAPED_UNICODE);
                    if ($json !== false) {
                        $upsertStmt->execute([(string)$rid, $json, (int)($claimItem['expiresAt'] ?? 0)]);
                    }
                }
            }
            phpPdoCommitTx($pdo);
            return $result;
        } catch (Throwable $e) {
            phpPdoRollbackTx($pdo);
            $empty = [];
            $noop = false;
            return $fn($empty, $noop);
        }
    }

    ensureStorageDirs();
    $store = getStoreFiles();
    $filePath = $store['dharma_claims'];
    $fp = @fopen($filePath, 'c+');
    if (!$fp) {
        $empty = [];
        $noop = false;
        return $fn($empty, $noop);
    }
    flock($fp, LOCK_EX);
    $rawStr = stream_get_contents($fp);
    $decoded = json_decode((string)$rawStr, true);
    $claims = prunePhpDharmaClaimsMap(is_array($decoded) ? $decoded : []);
    $shouldSave = false;
    $result = $fn($claims, $shouldSave);
    if ($shouldSave) {
        $claims = prunePhpDharmaClaimsMap($claims);
        $json = json_encode(count($claims) === 0 ? new stdClass() : $claims, JSON_UNESCAPED_UNICODE);
        if ($json !== false) {
            rewind($fp);
            ftruncate($fp, 0);
            fwrite($fp, $json);
            fflush($fp);
        }
    }
    flock($fp, LOCK_UN);
    fclose($fp);
    return $result;
}

function loadPhpDharmaClaims(): array
{
    $pdo = getPhpPdoConnection();
    if ($pdo instanceof PDO) {
        $nowMs = (int)round(microtime(true) * 1000);
        try {
            $stmt = $pdo->prepare('SELECT registration_id, json_value FROM dharma_claims WHERE expires_at > ?');
            $stmt->execute([$nowMs]);
            $rows = $stmt->fetchAll();
            $rawMap = [];
            foreach ($rows as $row) {
                $rid = (string)($row['registration_id'] ?? '');
                $decoded = json_decode((string)($row['json_value'] ?? ''), true);
                if ($rid !== '' && is_array($decoded)) {
                    $rawMap[$rid] = $decoded;
                }
            }
            return prunePhpDharmaClaimsMap($rawMap, $nowMs);
        } catch (Throwable $e) {
            return [];
        }
    }

    ensureStorageDirs();
    $store = getStoreFiles();
    $filePath = $store['dharma_claims'];
    if (!file_exists($filePath)) {
        return [];
    }
    $decoded = readJsonFileLocked($filePath);
    if (!is_array($decoded)) {
        return [];
    }
    return prunePhpDharmaClaimsMap($decoded);
}

function resolvePhpDharmaActor(array $auth, ?array $judge = null): array
{
    $role = (string)($auth['role'] ?? 'guest');
    if ($role === 'judge' && is_array($judge) && !empty($judge['id'])) {
        $jId = trim((string)$judge['id']);
        $jName = trim((string)($judge['name'] ?? ($auth['displayName'] ?? '')));
        return [
            'actorId' => 'judge:' . $jId,
            'judgeId' => $jId,
            'judgeName' => $jName !== '' ? $jName : 'กรรมการตัดสิน',
        ];
    }
    $userId = trim((string)($auth['userId'] ?? $role));
    $fallbackName = ($role === 'manager') ? 'ผู้จัดการแข่งขัน' : 'ผู้ดูแลระบบ';
    $disp = trim((string)($auth['displayName'] ?? ''));
    return [
        'actorId' => $role . ':' . ($userId !== '' ? $userId : $role),
        'judgeId' => '',
        'judgeName' => $disp !== '' ? $disp : $fallbackName,
    ];
}

function findPhpExistingDharmaGrader(array $db, string $regId): array
{
    $sheet = is_array($db['dharmaQuizSheets'][$regId] ?? null) ? $db['dharmaQuizSheets'][$regId] : null;
    $rawScores = is_array($db['scores'][$regId] ?? null) ? $db['scores'][$regId] : [];
    $judgeEntries = [];
    foreach ($rawScores as $jId => $val) {
        if (is_numeric($val)) {
            $judgeEntries[(string)$jId] = (float)$val;
        }
    }
    if (!$sheet && count($judgeEntries) === 0) {
        return ['hasGraded' => false, 'actorId' => '', 'graderName' => '', 'score' => null, 'method' => 'none', 'gradedAt' => ''];
    }
    $firstJudgeId = count($judgeEntries) > 0 ? (string)array_key_first($judgeEntries) : '';
    $firstScore = count($judgeEntries) > 0 ? (float)$judgeEntries[$firstJudgeId] : null;
    $graderJudgeId = trim((string)($sheet['gradedByJudgeId'] ?? $firstJudgeId));
    $actorId = trim((string)($sheet['gradedByActorId'] ?? ''));
    if ($actorId === '' && $graderJudgeId !== '' && $graderJudgeId !== 'admin' && $graderJudgeId !== '__direct__') {
        $actorId = 'judge:' . $graderJudgeId;
    }
    $graderName = trim((string)($sheet['gradedByName'] ?? ''));
    if ($graderName === '' && $graderJudgeId !== '') {
        if ($graderJudgeId === 'admin' || $graderJudgeId === '__direct__') {
            $graderName = 'ผู้ดูแลระบบ / ผู้จัดการแข่งขัน';
        } else {
            foreach (($db['judges'] ?? []) as $j) {
                if (($j['id'] ?? '') === $graderJudgeId) {
                    $graderName = trim((string)($j['name'] ?? ''));
                    break;
                }
            }
        }
    }
    return [
        'hasGraded' => true,
        'actorId' => $actorId,
        'graderName' => $graderName !== '' ? $graderName : 'กรรมการท่านอื่น',
        'score' => ($sheet && is_numeric($sheet['score'] ?? null)) ? (float)$sheet['score'] : $firstScore,
        'method' => $sheet ? 'sheet' : 'manual',
        'gradedAt' => (string)($sheet['gradedAt'] ?? ''),
    ];
}

function releasePhpDharmaClaimsByActor(string $actorId): void
{
    if (trim($actorId) === '') {
        return;
    }
    withLockedPhpDharmaClaims(function (&$claims, &$shouldSave) use ($actorId) {
        foreach ($claims as $rid => $c) {
            if (($c['actorId'] ?? '') === $actorId) {
                unset($claims[$rid]);
                $shouldSave = true;
            }
        }
    });
}

function deletePhpDharmaClaimsByRegIds(array $regIds): void
{
    $clean = [];
    foreach ($regIds as $rid) {
        $s = trim((string)$rid);
        if ($s !== '') $clean[] = $s;
    }
    if (count($clean) === 0) {
        return;
    }
    withLockedPhpDharmaClaims(function (&$claims, &$shouldSave) use ($clean) {
        foreach ($clean as $rid) {
            if (isset($claims[$rid])) {
                unset($claims[$rid]);
                $shouldSave = true;
            }
        }
    });
}
