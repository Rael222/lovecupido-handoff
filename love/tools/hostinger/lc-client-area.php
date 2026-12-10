<?php
/**
 * Plugin Name: Love Cupido — Área do cliente
 * Description: Atalhos da conta WooCommerce e cabeçalhos de privacidade do painel.
 */

if (!defined('ABSPATH')) {
    exit;
}

if (!defined('DISALLOW_FILE_EDIT')) {
    define('DISALLOW_FILE_EDIT', true);
}

add_action('template_redirect', static function (): void {
    if (!function_exists('is_account_page') || !is_account_page()) {
        return;
    }

    nocache_headers();
    header('Cache-Control: private, no-store, max-age=0', true);
    header('X-Content-Type-Options: nosniff', true);
    header('Referrer-Policy: same-origin', true);
    header('X-Robots-Tag: noindex, nofollow', true);
    $policy = "object-src 'none'; base-uri 'self'; frame-ancestors 'self'";
    if (!is_user_logged_in()) {
        $policy .= "; form-action 'self'";
    }
    header('Content-Security-Policy: ' . $policy, false);
    do_action('litespeed_control_set_nocache', 'Love Cupido account');
}, 20);

add_action('wp_enqueue_scripts', static function (): void {
    if (function_exists('is_account_page') && is_account_page()) {
        wp_enqueue_style('lc-client-area', plugins_url('lc-client-area.css', __FILE__), [], '20261209.2');
    }
});

add_action('woocommerce_account_dashboard', static function (): void {
    if (!is_user_logged_in()) {
        return;
    }

    $customer = wp_get_current_user();
    $name = $customer->first_name;
    $greeting = $name !== '' ? sprintf('Olá, %s', $name) : 'Sua área do cliente';
    $links = [
        'orders' => ['Meus pedidos', 'Consulte suas compras e acompanhe os pedidos.'],
        'downloads' => ['Meus downloads', 'Acesse os arquivos disponíveis nas suas compras.'],
        'edit-account' => ['Dados da conta', 'Atualize seu nome, e-mail ou senha.'],
    ];
    $menu = wc_get_account_menu_items();
    ?>
    <section class="lc-account" aria-labelledby="lc-account-title" lang="pt-BR">
      <div class="lc-account__hero">
        <div>
          <h2 id="lc-account-title"><?php echo esc_html($greeting); ?></h2>
          <p>Encontre suas compras ou crie um presente para quem você ama.</p>
          <a class="lc-account__primary" href="<?php echo esc_url(home_url('/criar/')); ?>">Criar um presente</a>
          <a class="lc-account__demo" href="<?php echo esc_url(home_url('/criar.html')); ?>">Experimentar o novo editor</a>
        </div>
        <img src="<?php echo esc_url(home_url('/assets/img/mascote-suporte.webp')); ?>" alt="" width="180" height="180">
      </div>
      <div class="lc-account__links">
        <?php foreach ($links as $endpoint => [$title, $description]) : ?>
          <?php if (isset($menu[$endpoint])) : ?>
            <a href="<?php echo esc_url(wc_get_account_endpoint_url($endpoint)); ?>">
              <strong><?php echo esc_html($title); ?></strong>
              <span><?php echo esc_html($description); ?></span>
            </a>
          <?php endif; ?>
        <?php endforeach; ?>
      </div>
    </section>
    <?php
}, 5);
