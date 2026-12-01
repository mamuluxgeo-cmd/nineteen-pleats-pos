<?php
require_once __DIR__ . '/includes/bootstrap.php';
require_once __DIR__ . '/includes/dining-tables.php';

try {
    page_tables();
} catch (Throwable $e) {
    pos_render_error($e);
}
