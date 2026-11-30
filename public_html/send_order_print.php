<?php
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/order-workflow.php';
require_once __DIR__ . '/includes/order-numbers.php';
require __DIR__ . '/includes/receipt-templates.php';

require_login();
session_write_close();
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

function json_fail(string $message, int $status = 400): void {
    http_response_code($status);
    echo json_encode(['ok'=>false,'message'=>$message], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$mode = $method === 'GET' ? ($_GET['print_mode'] ?? '') : ($_POST['print_mode'] ?? '');
$grouped = $mode === 'two-station-v2';
$split = $grouped || $mode === 'two-station-v1';
if ($method === 'GET' && $split) {
    echo json_encode(['ok' => true, 'print_mode' => $mode]);
    exit;
}
if ($method !== 'POST') json_fail('არასწორი მოთხოვნა.', 405);
if ($mode !== '' && !$split) json_fail('ბეჭდვის რეჟიმი არ არის მხარდაჭერილი.', 400);

$tableId = (int)($_POST['table_id'] ?? 0);
try {
    $barTemplate = receipt_template('bar');
    $kitchenTemplate = receipt_template('kitchen');
    $sent = pos_send_order($tableId, $split);
    $order = $sent['order'];
    $table = $sent['table'];
    $items = $sent['items'];
} catch (InvalidArgumentException $error) {
    json_fail($error->getMessage(), 409);
} catch (Throwable $error) {
    pos_render_error($error);
    exit;
}

$receiptNumber = receipt_number_for_order($order);
$barItems = $split ? array_values(array_filter($items, static fn(array $item): bool => $item['print_station'] === 'bar')) : $items;
$kitchenItems = $split ? array_values(array_filter($items, static fn(array $item): bool => $item['print_station'] === 'kitchen')) : $items;

$result = [
    'ok' => true,
    'print_mode' => $split ? $mode : 'legacy',
    'message' => 'შეკვეთა გაიგზავნა და მზადაა დასაბეჭდად.',
    'table_id' => $tableId,
    'order_id' => (int)$order['id'],
    'print_batch' => $split ? ((int)$order['id'] . '-' . (int)$items[0]['id']) : null,
    'receipt_number' => $receiptNumber,
    'bar' => (!$split || $barItems) ? [
        'text' => build_configurable_bar_receipt($table, $barItems, $receiptNumber),
        'font_size' => (int)$barTemplate['font_size'],
    ] : null,
    'kitchen' => (!$grouped && (!$split || $kitchenItems)) ? [
        'text' => build_configurable_kitchen_receipt($table, $kitchenItems, $receiptNumber),
        'font_size' => (int)$kitchenTemplate['font_size'],
    ] : null,
];

if ($grouped) {
    $result['kitchen_tickets'] = (object)pos_grouped_kitchen_tickets($table, $kitchenItems, $receiptNumber, (int)$kitchenTemplate['font_size']);
}

echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
