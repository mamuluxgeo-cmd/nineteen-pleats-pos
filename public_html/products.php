<?php
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/product-cost.php';

require_admin();
ensure_product_cost_schema();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';

    if ($action === 'save_product') {
        $id = (int)($_POST['id'] ?? 0);
        $name = trim($_POST['name'] ?? '');
        $price = max(0, (float)($_POST['price'] ?? 0));
        $cost = max(0, (float)($_POST['cost'] ?? 0));
        $categoryName = trim($_POST['category_name'] ?? 'სხვა');
        $isActive = isset($_POST['is_active']) ? 1 : 0;

        if ($name === '') {
            flash('პროდუქტის სახელი აუცილებელია.', 'warn');
            redirect_to('products', $id > 0 ? ['edit' => $id] : []);
        }
        if ($categoryName === '') $categoryName = 'სხვა';

        $stmt = db()->prepare('SELECT id FROM categories WHERE name=? LIMIT 1');
        $stmt->execute([$categoryName]);
        $categoryId = $stmt->fetchColumn();
        if (!$categoryId) {
            db()->prepare('INSERT INTO categories (name, is_active) VALUES (?, 1)')->execute([$categoryName]);
            $categoryId = db()->lastInsertId();
        }

        if ($id > 0) {
            $stmt = db()->prepare('UPDATE products SET category_id=?, name=?, price=?, cost=?, is_active=? WHERE id=?');
            $stmt->execute([$categoryId, $name, $price, $cost, $isActive, $id]);
            flash('პროდუქტი და თვითღირებულება განახლდა.');
        } else {
            $stmt = db()->prepare('INSERT INTO products (category_id, name, price, cost, is_active) VALUES (?, ?, ?, ?, ?)');
            $stmt->execute([$categoryId, $name, $price, $cost, $isActive]);
            flash('პროდუქტი დაემატა.');
        }
        redirect_to('products');
    }

    if ($action === 'toggle_product') {
        $id = (int)($_POST['id'] ?? 0);
        $active = (int)($_POST['is_active'] ?? 0);
        db()->prepare('UPDATE products SET is_active=? WHERE id=?')->execute([$active, $id]);
        flash($active ? 'პროდუქტი გააქტიურდა.' : 'პროდუქტი გაითიშა.');
        redirect_to('products');
    }
}

$edit = null;
if (!empty($_GET['edit'])) {
    $stmt = db()->prepare('SELECT p.*, c.name category_name FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.id=?');
    $stmt->execute([(int)$_GET['edit']]);
    $edit = $stmt->fetch() ?: null;
}

$products = db()->query('SELECT p.*, c.name category_name FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.is_active DESC, CASE WHEN c.name LIKE "%ხინკ%" THEN 0 WHEN c.name LIKE "%სასმ%" THEN 1 ELSE 2 END, c.sort_order, c.name, p.sort_order, p.name')->fetchAll();

render_header('პროდუქტები');
?>
<style>
.page-products .product-add-card form.cost-product-form{grid-template-columns:minmax(220px,1.35fr) 140px 150px minmax(180px,.9fr) 125px 160px!important}
/* Explorer-style product list: one product per row, on every screen. */
html body.app-shell .product-list-card.product-detail-list{padding:clamp(12px,1.5vw,20px)!important}
html body.app-shell .product-list-card.product-detail-list>h2{text-align:left!important;margin:0 0 12px!important}
html body.app-shell .product-list-card.product-detail-list .table-wrap{width:100%!important;overflow-x:auto!important;overflow-y:visible!important;border:1px solid #e5d1b6!important;border-radius:10px!important;background:#fffdf9!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table{display:table!important;width:100%!important;min-width:960px!important;border-collapse:collapse!important;border-spacing:0!important;background:#fffdf9!important;table-layout:auto!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table thead{display:table-header-group!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table tbody{display:table-row-group!important;width:auto!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table tr{display:table-row!important;width:auto!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important;transition:background .12s ease!important;background:#fffdf9!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table tbody>tr:nth-child(even){background:#faf6f0!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table tbody>tr:hover{background:#f0e5d4!important;box-shadow:none!important;transform:none!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table th,
html body.app-shell .product-list-card.product-detail-list .product-details-table td{display:table-cell!important;vertical-align:middle!important;padding:8px 11px!important;border:0!important;border-bottom:1px solid #eee3d5!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important;white-space:nowrap!important;width:auto!important;min-width:0!important;max-width:none!important;text-align:left!important;font-size:.81rem!important;line-height:1.35!important;color:#39271c!important;font-weight:500!important;background:transparent!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table th{background:#eae0d2!important;color:#5d4839!important;font-weight:850!important;border-bottom:1px solid #d8c3a9!important;font-size:.76rem!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table td:before{content:none!important;display:none!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table tbody tr:last-child td{border-bottom:0!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table td.product-name{font-weight:800!important;white-space:normal!important;overflow-wrap:anywhere!important;min-width:175px!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table td.product-category{color:#7a6657!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table .product-number{text-align:right!important;font-variant-numeric:tabular-nums!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table td.product-price{font-weight:800!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table td.product-profit{font-weight:750!important;color:#24733c!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table td.product-profit.negative{color:#b43129!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table .product-status{text-align:center!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table .product-status-label{display:inline-block;padding:3px 8px;border-radius:6px;background:#e8f5e5;color:#24733c;font-size:.72rem;font-weight:800}
html body.app-shell .product-list-card.product-detail-list .product-details-table .product-status-label.inactive{background:#f0e9e1;color:#786b5e}
html body.app-shell .product-list-card.product-detail-list .product-details-table .product-row-actions{display:flex;align-items:center;justify-content:flex-end;gap:5px;white-space:nowrap}
html body.app-shell .product-list-card.product-detail-list .product-details-table .product-row-actions form{display:inline-flex!important;width:auto!important;margin:0!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table .product-row-actions .btn{display:inline-flex!important;width:auto!important;min-height:29px!important;padding:5px 9px!important;border-radius:6px!important;font-size:.72rem!important;white-space:nowrap!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table .product-row-actions .edit{background:#2357a5;color:#fff!important}
@media(max-width:1120px){.page-products .product-add-card form.cost-product-form{grid-template-columns:1fr 1fr 1fr!important}.page-products .product-add-card form.cost-product-form .check,.page-products .product-add-card form.cost-product-form .btn{grid-column:auto!important}}
@media(max-width:820px){.page-products .product-add-card form.cost-product-form{grid-template-columns:1fr 1fr!important}.page-products .product-add-card form.cost-product-form .btn{grid-column:1/-1!important}}
@media(max-width:640px){.page-products .product-add-card form.cost-product-form{grid-template-columns:1fr!important}}


/* Fast local product search and combined filters. */
.product-detail-list .product-filter-bar{display:grid;grid-template-columns:minmax(190px,2fr) minmax(125px,1fr) minmax(105px,.8fr) minmax(85px,.65fr) minmax(85px,.65fr) minmax(150px,1.2fr) auto;gap:9px;align-items:end;padding:12px;margin:0 0 14px;border:1px solid #e5d1b6;border-radius:12px;background:#f8f1e8}
.product-detail-list .product-filter-bar[hidden]{display:none!important}
.product-detail-list .product-filter-bar label{min-width:0;display:grid;gap:5px;font-size:.75rem;font-weight:800;color:#65503e}
.product-detail-list .product-filter-bar input,.product-detail-list .product-filter-bar select{width:100%;min-width:0;min-height:38px!important;padding:7px 9px!important;border:1px solid #d8c3aa;border-radius:7px;font-size:.81rem!important;background:#fff;color:#39271c}
.product-detail-list .product-filter-bar input:focus,.product-detail-list .product-filter-bar select:focus{outline:2px solid #c4a779;outline-offset:1px}
.product-detail-list .product-filter-bar .product-filter-clear{min-height:38px!important;width:auto!important;padding:7px 10px!important;border-radius:7px;font-size:.75rem!important;background:#e8d9c6;color:#503a29!important;white-space:nowrap}
.product-detail-list .product-filter-message{margin:0 0 9px;font-size:.8rem;color:#a23b31;font-weight:700}
html body.app-shell .product-list-card.product-detail-list .product-details-table tr[hidden]{display:none!important}
html body.app-shell .product-list-card.product-detail-list .product-details-table .product-empty-row td{text-align:center!important;padding:22px 10px!important;color:#7a6657!important}
@media(max-width:1190px){.product-detail-list .product-filter-bar{grid-template-columns:repeat(3,minmax(0,1fr))}.product-detail-list .product-filter-search{grid-column:span 2}}
@media(max-width:700px){.product-detail-list .product-filter-bar{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.product-detail-list .product-filter-search{grid-column:1/-1}}
@media(max-width:350px){.product-detail-list .product-filter-bar{grid-template-columns:1fr}.product-detail-list .product-filter-search{grid-column:auto}}

/* Premium product editor modal */
.garbalia-product-modal[hidden]{display:none!important}
.garbalia-product-modal{position:fixed;inset:0;z-index:11000;display:grid;place-items:center;padding:18px;background:rgba(43,27,16,.48);backdrop-filter:blur(8px);opacity:0;transition:opacity .16s ease}
.garbalia-product-modal.is-open{opacity:1}
.garbalia-product-dialog{position:relative;width:min(660px,calc(100vw - 28px));max-height:calc(100dvh - 28px);overflow-y:auto;overflow-x:hidden;border:1px solid #e8d2b5;border-radius:28px;background:linear-gradient(180deg,#fffaf2 0%,#f7ead9 100%);box-shadow:0 30px 80px rgba(43,27,16,.34);padding:24px}
.garbalia-product-dialog:before{content:"";position:absolute;right:-38px;top:-38px;width:190px;height:150px;background:url('/Logo.png?v=12') center/contain no-repeat;opacity:.055;filter:brightness(0);pointer-events:none}
.garbalia-product-close{position:absolute;right:14px;top:14px;z-index:2;width:36px;height:36px;border:0;border-radius:50%;background:rgba(43,27,16,.09);color:#2b1b10;font-size:22px;font-weight:950;cursor:pointer}
.garbalia-product-modal-head{display:flex;align-items:center;gap:13px;padding-right:42px;margin-bottom:18px}
.garbalia-product-modal-logo{display:grid;place-items:center;flex:0 0 48px;width:48px;height:48px;border-radius:15px;background:#2b1b10;box-shadow:0 10px 24px rgba(43,27,16,.18)}
.garbalia-product-modal-logo img{width:34px;height:29px;object-fit:contain;filter:brightness(0) invert(1)}
.garbalia-product-modal-head h3{margin:0;font-size:1.28rem;font-weight:950;letter-spacing:-.02em;color:#2b1b10}
.garbalia-product-modal-head p{margin:4px 0 0;color:#7a6657;font-size:.86rem;font-weight:800}
.garbalia-product-form-slot .product-add-card{display:block!important;width:100%!important;max-width:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}
.garbalia-product-form-slot .product-add-card>h2{display:none!important}
body.app-shell.page-products .garbalia-product-dialog .product-add-card form.cost-product-form{display:grid!important;grid-template-columns:1fr 1fr!important;gap:12px!important;align-items:end!important}
body.app-shell.page-products .garbalia-product-dialog .product-add-card form.cost-product-form label{margin:0!important;padding:12px;border:1px solid rgba(43,27,16,.10);border-radius:15px;background:rgba(255,255,255,.72);font-size:.84rem!important}
body.app-shell.page-products .garbalia-product-dialog .product-add-card form.cost-product-form label:nth-of-type(1),
body.app-shell.page-products .garbalia-product-dialog .product-add-card form.cost-product-form label:nth-of-type(4){grid-column:1/-1!important}
body.app-shell.page-products .garbalia-product-dialog .product-add-card form.cost-product-form .check{grid-column:1/2!important;min-height:50px!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:9px!important}
body.app-shell.page-products .garbalia-product-dialog .product-add-card form.cost-product-form .check input{width:auto!important}
body.app-shell.page-products .garbalia-product-dialog .product-add-card form.cost-product-form>.btn{grid-column:2/3!important;min-height:50px!important;border-radius:14px!important;font-size:.92rem!important}
body.garbalia-modal-open{overflow:hidden!important}
@media(max-width:620px){
  .garbalia-product-modal{padding:8px}
  .garbalia-product-dialog{width:calc(100vw - 16px);max-height:calc(100dvh - 16px);padding:20px 15px 15px;border-radius:23px}
  .garbalia-product-modal-head{align-items:flex-start}
  body.app-shell.page-products .garbalia-product-dialog .product-add-card form.cost-product-form{grid-template-columns:1fr!important}
  body.app-shell.page-products .garbalia-product-dialog .product-add-card form.cost-product-form label,
  body.app-shell.page-products .garbalia-product-dialog .product-add-card form.cost-product-form .check,
  body.app-shell.page-products .garbalia-product-dialog .product-add-card form.cost-product-form>.btn{grid-column:1!important}
}
</style>
<div class="page-head"><h1>პროდუქტები</h1></div>
<section class="two-col">
  <div class="card">
    <h2><?= $edit ? 'რედაქტირება' : 'ახალი პროდუქტი' ?></h2>
    <form class="stack cost-product-form" method="post">
      <input type="hidden" name="action" value="save_product">
      <input type="hidden" name="id" value="<?= h($edit['id'] ?? '') ?>">
      <label>სახელი<input name="name" required value="<?= h($edit['name'] ?? '') ?>"></label>
      <label>გასაყიდი ფასი<input name="price" type="number" step="0.01" min="0" required value="<?= h($edit['price'] ?? '') ?>"></label>
      <label>თვითღირებულება<input name="cost" type="number" step="0.01" min="0" required value="<?= h($edit['cost'] ?? '0.00') ?>"></label>
      <label>კატეგორია<input name="category_name" value="<?= h($edit['category_name'] ?? 'სხვა') ?>"></label>
      <label class="check"><input type="checkbox" name="is_active" <?= !$edit || (int)$edit['is_active'] === 1 ? 'checked' : '' ?>> აქტიური</label>
      <button class="btn success">შენახვა</button>
    </form>
  </div>

  <div class="card product-list-card product-detail-list">
    <h2>პროდუქტების სია <small class="muted" id="product-visible-count" aria-live="polite" style="font-weight:500;font-size:.75rem;margin-left:8px"><?= count($products) ?> პროდუქტი</small></h2>
    <?php
      $filterCategories = [];
      foreach ($products as $filterProduct) {
          $key = $filterProduct['category_id'] === null ? 'none' : 'cat-' . (int)$filterProduct['category_id'];
          $filterCategories[$key] = $filterProduct['category_name'] ?? 'კატეგორიის გარეშე';
      }
      asort($filterCategories, SORT_NATURAL | SORT_FLAG_CASE);
    ?>
    <div class="product-filter-bar" id="product-filter-bar" role="group" aria-label="პროდუქტების ძებნა და ფილტრაცია" hidden>
      <label class="product-filter-search">ძებნა სახელით<input id="product-search" type="search" placeholder="მოძებნე პროდუქტი..." autocomplete="off"></label>
      <label>კატეგორია<select id="product-category-filter"><option value="">ყველა კატეგორია</option><?php foreach ($filterCategories as $key => $label): ?><option value="<?= h($key) ?>"><?= h($label) ?></option><?php endforeach; ?></select></label>
      <label>სტატუსი<select id="product-status-filter"><option value="">ყველა</option><option value="1">აქტიური</option><option value="0">გათიშული</option></select></label>
      <label>ფასი ₾ — დან<input id="product-min-price" type="number" min="0" step="0.01" placeholder="მინ."></label>
      <label>ფასი ₾ — მდე<input id="product-max-price" type="number" min="0" step="0.01" placeholder="მაქს."></label>
      <label>სორტირება<select id="product-sort"><option value="default">სტანდარტული</option><option value="name-asc">სახელი ↑</option><option value="name-desc">სახელი ↓</option><option value="category-asc">კატეგორია ↑</option><option value="category-desc">კატეგორია ↓</option><option value="price-asc">ფასი: დაბლიდან მაღლა</option><option value="price-desc">ფასი: მაღლიდან დაბლა</option><option value="status-desc">აქტიური პირველად</option><option value="status-asc">გათიშული პირველად</option><option value="profit-desc">მოგება: მაღლიდან დაბლა</option><option value="profit-asc">მოგება: დაბლიდან მაღლა</option></select></label>
      <button type="button" class="btn product-filter-clear" id="product-filter-clear">გასუფთავება</button>
    </div>
    <p class="product-filter-message" id="product-filter-message" role="status" hidden></p>
    <div class="table-wrap" tabindex="0" role="region" aria-label="პროდუქტების სია">
      <table class="product-details-table">
        <thead><tr><th scope="col">პროდუქტი</th><th scope="col">კატეგორია</th><th scope="col" class="product-number">ფასი</th><th scope="col" class="product-number">თვითღირებულება</th><th scope="col" class="product-number">მოგება / ც.</th><th scope="col" class="product-number">მარჟა</th><th scope="col" class="product-status">სტატუსი</th><th scope="col" style="text-align:right!important">მოქმედებები</th></tr></thead>
        <tbody>
        <?php foreach ($products as $p):
          $profit = product_unit_profit($p);
          $margin = product_margin_percent($p);
        ?>
          <tr data-product-row data-category="<?= h($p['category_id'] === null ? 'none' : 'cat-' . (int)$p['category_id']) ?>" data-price="<?= h($p['price']) ?>" data-active="<?= (int)$p['is_active'] ? 1 : 0 ?>" data-profit="<?= h($profit) ?>">
            <td class="product-name"><?= h($p['name']) ?></td>
            <td class="product-category"><?= h($p['category_name'] ?? 'კატეგორიის გარეშე') ?></td>
            <td class="product-number product-price"><?= money($p['price']) ?></td>
            <td class="product-number"><?= money($p['cost']) ?></td>
            <td class="product-number product-profit <?= $profit < 0 ? 'negative' : '' ?>"><?= money($profit) ?></td>
            <td class="product-number product-profit <?= $profit < 0 ? 'negative' : '' ?>"><?= h(number_format($margin, 1)) ?>%</td>
            <td class="product-status"><span class="product-status-label <?= (int)$p['is_active'] ? '' : 'inactive' ?>"><?= (int)$p['is_active'] ? 'აქტიური' : 'გათიშული' ?></span></td>
            <td><div class="product-row-actions">
              <a class="btn mini edit" href="<?= h(url_for('products', ['edit'=>(int)$p['id']])) ?>">რედაქტირება</a>
              <form method="post">
                <input type="hidden" name="action" value="toggle_product">
                <input type="hidden" name="id" value="<?= (int)$p['id'] ?>">
                <input type="hidden" name="is_active" value="<?= (int)$p['is_active'] ? 0 : 1 ?>">
                <button class="btn mini <?= (int)$p['is_active'] ? 'danger' : 'success' ?>"><?= (int)$p['is_active'] ? 'გათიშვა' : 'ჩართვა' ?></button>
              </form>
            </div></td>
          </tr>
        <?php endforeach; ?>
        <tr class="product-empty-row" id="product-filter-empty" <?= $products ? 'hidden' : '' ?>><td colspan="8"><?= $products ? 'ამ ფილტრებით პროდუქტი ვერ მოიძებნა.' : 'პროდუქტები არ არის დამატებული.' ?></td></tr>
        </tbody>
      </table>
    </div>
  </div>
</section>
<script>
(function () {
  function setupProductModal() {
    const addCard = document.querySelector('.product-add-card') || document.querySelector('.two-col > .card:first-child');
    const panel = document.querySelector('.product-top-panel');
    if (!addCard || !panel || document.querySelector('.garbalia-product-modal')) return;

    const editMode = new URLSearchParams(window.location.search).has('edit');
    const oldToggle = panel.querySelector('.product-add-toggle');
    if (!oldToggle) return;

    const toggle = oldToggle.cloneNode(true);
    oldToggle.replaceWith(toggle);
    toggle.textContent = editMode ? 'პროდუქტის რედაქტირება' : 'ახალი პროდუქტის დამატება';

    const holder = panel.querySelector('.product-add-holder');
    if (holder) holder.style.display = 'none';

    const modal = document.createElement('div');
    modal.className = 'garbalia-product-modal';
    modal.hidden = true;
    modal.innerHTML = '<section class="garbalia-product-dialog" role="dialog" aria-modal="true" aria-labelledby="garbalia-product-title">' +
      '<button type="button" class="garbalia-product-close" aria-label="დახურვა">×</button>' +
      '<div class="garbalia-product-modal-head"><span class="garbalia-product-modal-logo"><img src="/Logo.png?v=12" alt=""></span><div><h3 id="garbalia-product-title">' +
      (editMode ? 'პროდუქტის რედაქტირება' : 'ახალი პროდუქტის დამატება') +
      '</h3><p>' + (editMode ? 'შეცვალე პროდუქტის მონაცემები და შეინახე.' : 'შეავსე პროდუქტის ძირითადი მონაცემები.') +
      '</p></div></div><div class="garbalia-product-form-slot"></div></section>';

    document.body.appendChild(modal);
    modal.querySelector('.garbalia-product-form-slot').appendChild(addCard);
    addCard.hidden = false;

    function openModal() {
      modal.hidden = false;
      addCard.hidden = false;
      document.body.classList.add('garbalia-modal-open');
      window.requestAnimationFrame(function () {
        modal.classList.add('is-open');
        const firstInput = addCard.querySelector('input[name="name"]');
        if (firstInput) firstInput.focus();
      });
    }

    function closeModal() {
      if (editMode) {
        window.location.href = '/products';
        return;
      }
      modal.classList.remove('is-open');
      document.body.classList.remove('garbalia-modal-open');
      window.setTimeout(function () { modal.hidden = true; }, 160);
    }

    toggle.addEventListener('click', function (event) {
      event.preventDefault();
      openModal();
    });
    modal.querySelector('.garbalia-product-close').addEventListener('click', closeModal);
    modal.addEventListener('click', function (event) {
      if (event.target === modal) closeModal();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !modal.hidden) closeModal();
    });

    if (editMode) openModal();
  }


  function setupProductFilters() {
    const bar = document.getElementById('product-filter-bar');
    const tbody = document.querySelector('.product-details-table tbody');
    if (!bar || !tbody) return;
    const search = document.getElementById('product-search');
    const category = document.getElementById('product-category-filter');
    const status = document.getElementById('product-status-filter');
    const min = document.getElementById('product-min-price');
    const max = document.getElementById('product-max-price');
    const sort = document.getElementById('product-sort');
    const count = document.getElementById('product-visible-count');
    const empty = document.getElementById('product-filter-empty');
    const message = document.getElementById('product-filter-message');
    const normalize = function (value) {
      return String(value).normalize('NFC').toLocaleLowerCase('ka').trim();
    };
    const collator = new Intl.Collator('ka', {numeric: true, sensitivity: 'base'});
    const entries = Array.from(tbody.querySelectorAll('tr[data-product-row]')).map(function (row, index) {
      const name = row.querySelector('.product-name').textContent.trim();
      const categoryName = row.querySelector('.product-category').textContent.trim();
      return {row: row, index: index, name: name, searchName: normalize(name), categoryName: categoryName,
        category: row.dataset.category, active: row.dataset.active, price: Number(row.dataset.price), profit: Number(row.dataset.profit)};
    });
    let previousSort = null;
    function applyFilters() {
      const terms = normalize(search.value).split(/\s+/).filter(Boolean);
      const low = min.value === '' ? null : min.valueAsNumber;
      const high = max.value === '' ? null : max.valueAsNumber;
      const invalid = min.validity.badInput || max.validity.badInput ||
        (low !== null && (!Number.isFinite(low) || low < 0)) ||
        (high !== null && (!Number.isFinite(high) || high < 0)) ||
        (low !== null && high !== null && low > high);
      message.hidden = !invalid;
      message.textContent = invalid ? 'მიუთითე სწორი ფასის დიაპაზონი (მინიმალური ფასი მაქსიმალურზე მეტი არ უნდა იყოს).' : '';
      let visible = 0;
      entries.forEach(function (entry) {
        const match = !invalid && terms.every(function (term) { return entry.searchName.includes(term); }) &&
          (!category.value || entry.category === category.value) &&
          (!status.value || entry.active === status.value) &&
          (low === null || entry.price >= low) &&
          (high === null || entry.price <= high);
        entry.row.hidden = !match;
        if (match) visible++;
      });
      if (sort.value !== previousSort) {
        const order = entries.slice();
        const parts = sort.value.split('-');
        const field = parts[0];
        const direction = parts[1] === 'desc' ? -1 : 1;
        order.sort(function (a, b) {
          let result = 0;
          if (field === 'name') result = collator.compare(a.name, b.name);
          else if (field === 'category') result = collator.compare(a.categoryName, b.categoryName);
          else if (field === 'price') result = a.price - b.price;
          else if (field === 'profit') result = a.profit - b.profit;
          else if (field === 'status') result = Number(a.active) - Number(b.active);
          return result * direction || a.index - b.index;
        });
        const fragment = document.createDocumentFragment();
        order.forEach(function (entry) { fragment.appendChild(entry.row); });
        tbody.insertBefore(fragment, empty);
        previousSort = sort.value;
      }
      count.textContent = visible + ' / ' + entries.length + ' პროდუქტი';
      empty.hidden = visible !== 0;
    }
    [search, min, max].forEach(function (control) { control.addEventListener('input', applyFilters); });
    [category, status, sort].forEach(function (control) { control.addEventListener('change', applyFilters); });
    document.getElementById('product-filter-clear').addEventListener('click', function () {
      [search, category, status, min, max].forEach(function (control) { control.value = ''; });
      sort.value = 'default';
      applyFilters();
      search.focus();
    });
    bar.hidden = false;
    applyFilters();
  }
  setupProductFilters();

  window.addEventListener('load', setupProductModal);
})();
</script>
<?php render_footer();
