<?php
// Extend the restaurant's existing seating catalog without rewriting any live row.
// If staff have a custom layout or an inactive target, keep the old list on screen.
function pos_extend_dining_tables(PDO $pdo, array $activeTables): ?bool {
    $expected = [];
    for ($n = 1; $n <= 15; $n++) $expected['მაგიდა ' . $n] = $n;
    $expected['VIP მაგიდა'] = 16;
    $seen = [];
    foreach ($activeTables as $table) {
        if (pos_is_takeaway($table)) continue;
        $name = (string)$table['name'];
        if (preg_match('/^(?:VIP(?: მაგიდა)?|მაგიდა VIP)$/iuD', trim($name))) $name = 'VIP მაგიდა';
        if (!isset($expected[$name]) || isset($seen[$name])) return null;
        $seen[$name] = true;
    }
    $missing = array_diff_key($expected, $seen);
    if (!$missing) return false;

    // A single atomic insert, never DELETE, RENAME, or activate a saved table.
    // Duplicate keys can only be a concurrent refresh or an inactive/aliased row.
    $lookup = $pdo->prepare('SELECT name FROM restaurant_tables WHERE name IN (' . implode(',', array_fill(0, count($missing), '?')) . ')');
    $lookup->execute(array_keys($missing));
    if ($lookup->fetchColumn() !== false) return true;
    $sql = 'INSERT INTO restaurant_tables (name, sort_order, is_active) VALUES ' . implode(',', array_fill(0, count($missing), '(?,?,1)'));
    $values = [];
    foreach ($missing as $name => $position) {
        $values[] = $name;
        $values[] = $position;
    }
    try {
        $pdo->prepare($sql)->execute($values);
    } catch (PDOException $e) {
        if ((int)($e->errorInfo[1] ?? 0) !== 1062) throw $e;
        // Another session may have added the same rows. Reload before deciding.
    }
    return true;
}

function pos_has_requested_seating(array $activeTables): bool {
    $names = [];
    foreach ($activeTables as $table) {
        if (pos_is_takeaway($table)) continue;
        $name = (string)$table['name'];
        if (preg_match('/^(?:VIP(?: მაგიდა)?|მაგიდა VIP)$/iuD', trim($name))) $name = 'VIP მაგიდა';
        if (isset($names[$name])) return false;
        $names[$name] = true;
    }
    if (count($names) !== 16 || !isset($names['VIP მაგიდა'])) return false;
    for ($n = 1; $n <= 15; $n++) if (!isset($names['მაგიდა ' . $n])) return false;
    return true;
}

function page_tables(): void {
    require_login();
    $day = active_day();
    if (!$day) { flash('ჯერ გახსენი სამუშაო დღე.', 'warn'); redirect_to('day'); }
    render_header('მაგიდები');
    $stmt = db()->prepare(
        "SELECT t.id, t.name, t.sort_order, o.id AS order_id,
                COALESCE(SUM(CASE WHEN oi.is_cancelled=0 THEN oi.quantity * oi.price ELSE 0 END), 0) AS order_total,
                COALESCE(SUM(CASE WHEN oi.is_cancelled=0 AND oi.sent_at IS NULL THEN 1 ELSE 0 END), 0) AS unsent_count
         FROM restaurant_tables t
         LEFT JOIN (
           SELECT table_id, MAX(id) AS id
           FROM orders
           WHERE business_day_id=? AND status='open'
           GROUP BY table_id
         ) current_orders ON current_orders.table_id=t.id
         LEFT JOIN orders o ON o.id=current_orders.id
         LEFT JOIN order_items oi ON oi.order_id=o.id
         WHERE t.is_active=1
         GROUP BY t.id, t.name, t.sort_order, o.id
         ORDER BY t.sort_order, t.id"
    );
    $stmt->execute([(int)$day['id']]);
    $tables = $stmt->fetchAll();
    try {
        if (pos_extend_dining_tables(db(), $tables) === true) {
            $stmt->execute([(int)$day['id']]);
            $tables = $stmt->fetchAll();
        }
    } catch (PDOException $e) {
        error_log('POS seating extension did not complete: ' . $e->getCode());
    }
    echo '<div class="page-head"><h1>მაგიდები</h1><span class="pill">დღე #'.(int)$day['id'].'</span></div>';
    if (!pos_has_requested_seating($tables)) {
        echo '<div class="warn">15 მაგიდისა და VIP-ის დამატებას არსებული სიის გადამოწმება სჭირდება. არსებული მაგიდები უცვლელია.</div>';
    }
    echo '<div class="tables-grid">';
    foreach ($tables as $table) {
        $hasOrder = !empty($table['order_id']);
        $total = (float)$table['order_total'];
        $unsent = (int)$table['unsent_count'];
        $class = !$hasOrder ? 'free' : ($unsent > 0 ? 'pending' : 'occupied');
        $status = !$hasOrder ? 'თავისუფალი' : ($unsent > 0 ? 'გასაგზავნია · '.money($total) : money($total));
        echo '<a class="table-card '.$class.'" href="'.h(url_for('table', ['id'=>(int)$table['id']])).'"><span>'.h($table['name']).'</span><strong>'.h($status).'</strong></a>';
    }
    echo '</div>';
    render_footer();
}
