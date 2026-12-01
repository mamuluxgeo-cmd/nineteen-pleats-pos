<?php
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/actions.php';

try {
    handle_post_action();
    require_login();

    $day = active_day();
    if (!$day) {
        flash('ჯერ გახსენი სამუშაო დღე.', 'warn');
        redirect_to('day');
    }

    $tableId = (int)($_GET['id'] ?? 0);
    $table = fetch_table($tableId);
    if (!$table) redirect_to('tables');

    $order = current_open_order((int)$day['id'], $tableId);
    $items = [];
    $total = 0.0;
    $unsentCount = 0;

    if ($order) {
        $items = order_items((int)$order['id']);
        foreach ($items as $item) {
            if ((int)$item['is_cancelled'] === 1) continue;
            $total += (float)$item['quantity'] * (float)$item['price'];
            if (empty($item['sent_at'])) $unsentCount++;
        }
    }

    // Only active fields needed by the POS are selected, reducing transfer and hydration work.
    $products = db()->query(
        'SELECT p.id, p.name, p.price, c.name category_name '
        . 'FROM products p LEFT JOIN categories c ON c.id=p.category_id '
        . 'WHERE p.is_active=1 '
        . 'ORDER BY CASE WHEN c.name LIKE "%ხინკ%" THEN 0 WHEN c.name LIKE "%სასმ%" THEN 1 ELSE 2 END, '
        . 'c.sort_order, c.name, p.sort_order, p.name'
    )->fetchAll();

    render_header($table['name']);

    $receiptBadge = '';
    if ($order && (int)($order['receipt_number'] ?? 0) > 0) {
        $receiptBadge = '<div class="pill" data-open-receipt-number="1" style="background:#2b1b10;color:#fff;font-weight:950">ქვითარი #'.(int)$order['receipt_number'].'</div>';
    }

    $orderId = (int)($order['id'] ?? 0);
    $serviceRate = pos_is_takeaway($table) ? 0 : 10;
    echo '<div class="page-head" data-order-id="'.$orderId.'" data-service-rate="'.$serviceRate.'"><h1>'.h($table['name']).'</h1>'.$receiptBadge.'<div class="total-box" data-subtotal="'.number_format($total, 2, '.', '').'">'.money($total).'</div></div>';
    echo <<<'POS_CATALOG_STYLE'

<style>
/* The order column grows with its contents; only the document scrolls. */
html body.app-shell .pos-grid>.card.current-order-card,
html body.app-shell.page-table .pos-grid>.card.current-order-card{
  position:static!important;
  inset:auto!important;
  align-self:start!important;
  height:auto!important;
  min-height:0!important;
  max-height:none!important;
  overflow:visible!important;
}
/* Scoped to the order-entry catalogue. */
html body.app-shell .pos-grid>.product-catalog-card .category-products-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:5px 8px!important;margin:0 0 8px}
html body.app-shell .pos-grid>.product-catalog-card .category-title{margin:7px 0 5px!important;padding:6px 9px!important}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row{display:grid!important;grid-template-columns:minmax(0,1fr) 42px 30px minmax(62px,auto)!important;align-items:center!important;gap:5px!important;min-height:48px!important;min-width:0!important;margin:0!important;padding:6px!important;border:1px solid #e5d1b6!important;border-radius:10px!important;background:#fffaf4!important;box-shadow:none!important;transition:background .12s ease!important}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row:hover{margin:0!important;padding:6px!important;background:#fff!important}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .product-name{grid-column:1!important;min-width:0!important;overflow-wrap:anywhere!important}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .product-name strong{font-size:.8rem!important;line-height:1.15!important}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .product-name small{font-size:.68rem!important;line-height:1.1!important;margin-top:3px!important}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .qty-input{grid-column:2!important;width:100%!important;min-width:0!important;min-height:32px!important;height:32px!important;padding:4px 2px!important;border-radius:7px!important;font-size:.8rem!important;text-align:center!important}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .comment-toggle-btn{grid-column:3!important;display:inline-grid;place-items:center;width:30px;height:32px;padding:0;border:1px solid #d3ad81;border-radius:7px;background:#fff;color:#79532f;cursor:pointer}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .comment-toggle-btn[hidden]{display:none!important}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .comment-toggle-btn[aria-expanded="true"],html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .comment-toggle-btn.has-comment{background:#ead5b6;color:#51321a;border-color:#b88d59}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .comment-toggle-btn svg{width:15px;height:15px}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .add-product-btn{grid-column:4!important;width:100%!important;min-width:0!important;min-height:32px!important;padding:5px 7px!important;border-radius:7px!important;font-size:.72rem!important;white-space:nowrap!important}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .product-comment-wrap{grid-column:1/-1!important;min-width:0}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .product-comment-wrap[hidden]{display:none!important}
html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .product-comment-wrap input{width:100%!important;min-height:32px!important;padding:6px 8px!important;border-radius:7px!important;font-size:.78rem!important}
@media(min-width:1081px) and (max-width:1230px),(min-width:561px) and (max-width:700px){
  html body.app-shell .pos-grid>.product-catalog-card .compact-product-row{grid-template-columns:minmax(0,1fr) 42px 30px minmax(62px,auto)!important;gap:4px!important}
  html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .product-name{grid-column:1/-1!important}
  html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .qty-input{grid-column:2!important}
}
@media(max-width:560px){
  html body.app-shell .pos-grid>.product-catalog-card .category-products-grid{grid-template-columns:minmax(0,1fr)!important}
  html body.app-shell .pos-grid>.product-catalog-card .compact-product-row{grid-template-columns:minmax(0,1fr) 45px 34px minmax(68px,auto)!important}
  html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .comment-toggle-btn{width:34px;height:36px}
  html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .qty-input,html body.app-shell .pos-grid>.product-catalog-card .compact-product-row .add-product-btn{min-height:36px!important}
}
</style>

POS_CATALOG_STYLE;
    echo '<section class="pos-grid"><div class="card product-catalog-card"><h2>პროდუქტის დამატება</h2>';

    if (!$products) echo '<p class="muted">პროდუქტები ჯერ არ არის დამატებული.</p>';
    $cat = null;
    $gridOpen = false;
    foreach ($products as $product) {
        if (!$gridOpen || $cat !== $product['category_name']) {
            if ($gridOpen) echo '</div>';
            $cat = $product['category_name'];
            echo '<h3 class="category-title">'.h($cat ?: 'სხვა').'</h3><div class="category-products-grid">';
            $gridOpen = true;
        }
        $productId = (int)$product['id'];
        echo '<form class="product-row compact-product-row" method="post">'
            . '<input type="hidden" name="action" value="add_item">'
            . '<input type="hidden" name="table_id" value="'.$tableId.'">'
            . '<input type="hidden" name="product_id" value="'.$productId.'">'
            . '<div class="product-name"><strong>'.h($product['name']).'</strong><small>'.money($product['price']).'</small></div>'
            . '<input class="qty-input" name="quantity" type="number" min="1" step="1" value="1" aria-label="რაოდენობა">'
            . '<button type="button" class="comment-toggle-btn" hidden aria-expanded="false" aria-controls="product-comment-'.$productId.'" title="კომენტარი" aria-label="კომენტარი">'
            . '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5-13 13H3v-5Z"/><path d="m13 6 5 5"/></svg></button>'
            . '<button type="submit" class="btn add-product-btn">დამატება</button>'
            . '<div class="product-comment-wrap" id="product-comment-'.$productId.'"><input name="comment" placeholder="კომენტარი" aria-label="პროდუქტის კომენტარი" maxlength="250"></div></form>';
    }
    if ($gridOpen) echo '</div>';

    echo '</div><div class="card current-order-card"><h2>მიმდინარე შეკვეთა</h2>';
    if (!$items) echo '<p class="muted">შეკვეთა ჯერ ცარიელია.</p>';

    foreach ($items as $item) {
        $cancelled = (int)$item['is_cancelled'] === 1;
        $sent = !empty($item['sent_at']);
        $statusClass = $cancelled ? 'cancelled' : ($sent ? 'sent-item' : 'unsent-item');
        echo '<div class="order-item '.$statusClass.'"><div><strong>'.h(qty($item['quantity']).' x '.$item['product_name']).'</strong>'
            . '<small>'.money($item['price']).' / ჯამი: '.money((float)$item['price']*(float)$item['quantity']).'</small>';
        if ($item['comment']) echo '<em>'.h($item['comment']).'</em>';
        if ($sent && !$cancelled) echo '<small class="sent">გაგზავნილია</small>';
        if (!$sent && !$cancelled) echo '<small class="unsent-text">გასაგზავნია</small>';
        if ($cancelled) echo '<small class="danger-text">გაუქმებულია: '.h($item['cancel_reason']).'</small>';
        echo '</div>';

        if (!$cancelled) {
            echo '<form class="cancel-form" method="post">'
                . '<input type="hidden" name="action" value="cancel_item">'
                . '<input type="hidden" name="table_id" value="'.$tableId.'">'
                . '<input type="hidden" name="item_id" value="'.(int)$item['id'].'">'
                . '<select name="cancel_reason"><option>შეცდომით დაემატა</option><option>კლიენტმა გადაიფიქრა</option><option>პროდუქტი აღარ არის</option><option>სხვა</option></select>'
                . '<input name="cancel_reason_custom" placeholder="დამატებით">'
                . '<button class="btn danger">გაუქმება</button></form>';
        }
        echo '</div>';
    }

    echo '<div class="actions"><form class="send-order-form" method="post">'
        . '<input type="hidden" name="action" value="send_order">'
        . '<input type="hidden" name="table_id" value="'.$tableId.'">'
        . '<button class="btn primary" '.($unsentCount <= 0 ? 'disabled' : '').'>შეკვეთის გაგზავნა / ბეჭდვა</button>'
        . '</form></div>';

    if ($order) {
        echo '<hr><h2>მაგიდის დახურვა</h2><form class="close-form" method="post" data-service-rate="'.$serviceRate.'">'
            . '<input type="hidden" name="action" value="close_order">'
            . '<input type="hidden" name="table_id" value="'.$tableId.'">'
            . '<input type="hidden" name="expected_order_id" value="'.$orderId.'">'
            . '<label>გადახდის ტიპი<select id="payment_type" name="payment_type"><option value="cash">ნაღდი</option><option value="card">ბარათი</option><option value="mixed">შერეული</option></select></label>'
            . '<div id="mixed_fields" class="mixed-fields"><label>ნაღდი<input name="cash_amount" type="number" step="0.01" min="0"></label><label>ბარათი<input name="card_amount" type="number" step="0.01" min="0"></label></div>'
            . '<button class="btn success">საბოლოო ანგარიში</button></form>';
    }

    echo '</div></section>';
    echo '<script defer src="/assets/table-fast-actions.js?v=5"></script>';
    render_footer();
} catch (Throwable $e) {
    pos_render_error($e);
}
