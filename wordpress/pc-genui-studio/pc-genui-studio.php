<?php
/**
 * Plugin Name: PyCentric Generative UI Studio
 * Plugin URI: https://pycentric.tech/pc-genui-studio
 * Description: Embed generative UI calculators, quote tables, and charts via [pc_genui_studio] shortcode. Zero-dep static React 19 SPA for Afrihost cPanel hosting.
 * Version: 0.1.0
 * Author: PyCentric (Pty) Ltd
 * Author URI: https://pycentric.tech
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: pc-genui-studio
 * Requires at least: 5.8
 * Requires PHP: 8.2
 * Tested up to: 6.5
 */

if (!defined('ABSPATH')) {
    exit;
}

define('PC_GENUI_STUDIO_VERSION', '0.1.0');
define('PC_GENUI_STUDIO_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('PC_GENUI_STUDIO_PLUGIN_URL', plugin_dir_url(__FILE__));
define('PC_GENUI_STUDIO_ASSETS_DIR', PC_GENUI_STUDIO_PLUGIN_DIR . 'assets/');
define('PC_GENUI_STUDIO_ASSETS_URL', PC_GENUI_STUDIO_PLUGIN_URL . 'assets/');

final class PC_GenUI_Studio {
    private static ?self $instance = null;
    private array $default_config = [
        'theme' => 'auto',
        'spec_url' => '',
        'streaming' => false,
        'offline' => true,
        'calm_mode' => false,
    ];

    private function __construct() {
        add_action('init', [$this, 'register_shortcode']);
        add_action('wp_enqueue_scripts', [$this, 'enqueue_assets']);
        add_action('admin_menu', [$this, 'add_admin_menu']);
        add_action('admin_init', [$this, 'register_settings']);
        add_filter('plugin_action_links_' . plugin_basename(__FILE__), [$this, 'add_settings_link']);
    }

    public static function instance(): self {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    public function register_shortcode(): void {
        add_shortcode('pc_genui_studio', [$this, 'render_shortcode']);
    }

    public function render_shortcode(array $atts = [], string $content = ''): string {
        $atts = shortcode_atts([
            'theme' => '',
            'spec_url' => '',
            'streaming' => '',
            'offline' => '',
            'calm_mode' => '',
            'spec' => '',
        ], $atts, 'pc_genui_studio');

        $config = $this->get_effective_config($atts);
        $spec_json = $this->resolve_spec($atts['spec'], $config['spec_url']);

        $nonce = wp_create_nonce('pc_genui_studio_' . get_current_blog_id());

        ob_start();
        ?>
        <div id="genui-root" 
             data-config="<?php echo esc_attr(wp_json_encode($config)); ?>"
             data-spec="<?php echo esc_attr($spec_json); ?>"
             data-nonce="<?php echo esc_attr($nonce); ?>"
             class="pc-genui-studio-container">
            <div class="pc-genui-studio-loading" role="status" aria-live="polite">
                <div class="pc-genui-spinner"></div>
                <p><?php esc_html_e('Loading Generative UI Studio...', 'pc-genui-studio'); ?></p>
            </div>
            <noscript>
                <div class="pc-genui-noscript">
                    <p><?php esc_html_e('This calculator requires JavaScript to function. Please enable JavaScript in your browser settings.', 'pc-genui-studio'); ?></p>
                </div>
            </noscript>
        </div>
        <?php
        return ob_get_clean();
    }

    private function get_effective_config(array $atts): array {
        $options = get_option('pc_genui_studio_settings', []);
        $config = $this->default_config;

        foreach ($config as $key => $default) {
            $option_key = str_replace('_', '-', $key);
            if (isset($atts[$option_key]) && $atts[$option_key] !== '') {
                $config[$key] = $this->sanitize_config_value($key, $atts[$option_key]);
            } elseif (isset($options[$key])) {
                $config[$key] = $options[$key];
            }
        }

        return $config;
    }

    private function sanitize_config_value(string $key, mixed $value): mixed {
        switch ($key) {
            case 'theme':
                return in_array($value, ['light', 'dark', 'high-contrast', 'auto'], true) ? $value : 'auto';
            case 'spec_url':
                return esc_url_raw($value);
            case 'streaming':
            case 'offline':
            case 'calm_mode':
                return (bool) $value;
            default:
                return $value;
        }
    }

    private function resolve_spec(string $spec_attr, string $spec_url): string {
        if (!empty($spec_attr)) {
            return wp_json_encode(json_decode($spec_attr, true) ?: []);
        }

        if (!empty($spec_url)) {
            $spec_file = $this->resolve_spec_file($spec_url);
            if ($spec_file !== false) {
                return $spec_file;
            }
        }

        return wp_json_encode($this->get_default_spec());
    }

    private function resolve_spec_file(string $spec_url): string|false {
        $upload_dir = wp_upload_dir();
        $base_path = $upload_dir['basedir'];
        $base_url = $upload_dir['baseurl'];

        $relative_path = str_replace($base_url, '', $spec_url);
        $relative_path = ltrim($relative_path, '/');

        $full_path = trailingslashit($base_path) . $relative_path;

        if (file_exists($full_path) && is_readable($full_path)) {
            $content = file_get_contents($full_path);
            if ($content !== false) {
                $decoded = json_decode($content, true);
                if (json_last_error() === JSON_ERROR_NONE) {
                    return wp_json_encode($decoded);
                }
            }
        }

        $wp_content_dir = WP_CONTENT_DIR;
        $relative_to_wp = str_replace($wp_content_dir, '', $full_path);
        $relative_to_wp = ltrim($relative_to_wp, '/');
        $alt_path = trailingslashit($wp_content_dir) . $relative_to_wp;

        if (file_exists($alt_path) && is_readable($alt_path)) {
            $content = file_get_contents($alt_path);
            if ($content !== false) {
                $decoded = json_decode($content, true);
                if (json_last_error() === JSON_ERROR_NONE) {
                    return wp_json_encode($decoded);
                }
            }
        }

        return false;
    }

    private function get_default_spec(): array {
        return [
            'version' => 1,
            'tokens' => [
                'colors' => [
                    '--color-primary' => '#1e3a5f',
                    '--color-secondary' => '#006d77',
                    '--color-accent' => '#e8a838',
                    '--color-success' => '#2d8a3e',
                    '--color-warning' => '#c47600',
                    '--color-error' => '#c0392b',
                ],
                'spacing' => [
                    '--spacing-xs' => '4px',
                    '--spacing-sm' => '8px',
                    '--spacing-md' => '16px',
                    '--spacing-lg' => '24px',
                    '--spacing-xl' => '32px',
                ],
                'radius' => [
                    '--radius-sm' => '4px',
                    '--radius-md' => '8px',
                    '--radius-lg' => '12px',
                    '--radius-full' => '9999px',
                ],
                'font' => [
                    '--font-sans' => 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                    '--font-mono' => '"SF Mono", "Fira Code", monospace',
                ],
            ],
            'components' => [
                [
                    'id' => 'kpi-revenue',
                    'type' => 'kpi-card',
                    'layout' => 'card',
                    'title' => 'Monthly Revenue',
                    'schema' => [
                        'type' => 'object',
                        'properties' => [
                            'currentMonth' => ['type' => 'number', 'minimum' => 0],
                            'previousMonth' => ['type' => 'number', 'minimum' => 0],
                            'target' => ['type' => 'number', 'minimum' => 0],
                        ],
                        'required' => ['currentMonth', 'previousMonth', 'target'],
                    ],
                ],
                [
                    'id' => 'kpi-customers',
                    'type' => 'kpi-card',
                    'layout' => 'card',
                    'title' => 'Active Customers',
                    'schema' => [
                        'type' => 'object',
                        'properties' => [
                            'current' => ['type' => 'number', 'minimum' => 0],
                            'previous' => ['type' => 'number', 'minimum' => 0],
                            'growth' => ['type' => 'number'],
                        ],
                        'required' => ['current', 'previous', 'growth'],
                    ],
                ],
                [
                    'id' => 'loan-calculator',
                    'type' => 'calculator',
                    'layout' => 'full',
                    'title' => 'Loan Calculator',
                    'description' => 'Calculate monthly payments for business loans',
                    'schema' => [
                        'type' => 'object',
                        'properties' => [
                            'principalCents' => ['type' => 'number', 'minimum' => 10000, 'maximum' => 1000000000],
                            'rateBps' => ['type' => 'number', 'minimum' => 0, 'maximum' => 3000],
                            'termMonths' => ['type' => 'number', 'minimum' => 1, 'maximum' => 360],
                        ],
                        'required' => ['principalCents', 'rateBps', 'termMonths'],
                    ],
                ],
                [
                    'id' => 'quote-table',
                    'type' => 'quote-table',
                    'layout' => 'full',
                    'title' => 'Quote Generator',
                    'description' => 'Generate professional quotes with ZAR pricing',
                    'schema' => [
                        'type' => 'object',
                        'properties' => [
                            'rows' => [
                                'type' => 'array',
                                'items' => [
                                    'type' => 'object',
                                    'properties' => [
                                        'item' => ['type' => 'string', 'minLength' => 1],
                                        'qty' => ['type' => 'number', 'minimum' => 1],
                                        'unitPriceCents' => ['type' => 'number', 'minimum' => 0],
                                    ],
                                    'required' => ['item', 'qty', 'unitPriceCents'],
                                ],
                            ],
                        ],
                        'required' => ['rows'],
                    ],
                ],
            ],
        ];
    }

    public function enqueue_assets(): void {
        if (!self::should_load_assets()) {
            return;
        }

        $assets_dir = PC_GENUI_STUDIO_ASSETS_DIR;
        $assets_url = PC_GENUI_STUDIO_ASSETS_URL;

        $js_file = $assets_dir . 'index.js';
        $css_file = $assets_dir . 'style.css';

        $js_url = $assets_url . 'index.js';
        $css_url = $assets_url . 'style.css';

        $js_exists = file_exists($js_file);
        $css_exists = file_exists($css_file);

        if (!$js_exists || !$css_exists) {
            $this->maybe_generate_asset_placeholders();
            return;
        }

        $js_version = filemtime($js_file);
        $css_version = filemtime($css_file);

        wp_enqueue_script(
            'pc-genui-studio',
            $js_url,
            [],
            $js_version,
            true
        );

        wp_enqueue_style(
            'pc-genui-studio',
            $css_url,
            [],
            $css_version
        );

        $inline_script = "
            (function() {
                var roots = document.querySelectorAll('#genui-root[data-config]');
                roots.forEach(function(root) {
                    try {
                        var config = JSON.parse(root.getAttribute('data-config'));
                        var spec = JSON.parse(root.getAttribute('data-spec'));
                        if (window.pcGenUIStudio && window.pcGenUIStudio.mount) {
                            window.pcGenUIStudio.mount(root, config, spec);
                        }
                    } catch (e) {
                        console.error('PC GenUI Studio: Failed to initialize', e);
                    }
                });
            })();
        ";

        wp_add_inline_script('pc-genui-studio', $inline_script, 'after');
    }

    private function maybe_generate_asset_placeholders(): void {
        if (!is_admin()) {
            return;
        }

        $notice = sprintf(
            '<div class="notice notice-warning is-dismissible"><p>%s</p></div>',
            esc_html__('PC GenUI Studio: Built assets not found. Please run "bun run build" in the plugin source directory and copy the dist/ contents to wordpress/pc-genui-studio/assets/', 'pc-genui-studio')
        );
        add_action('admin_notices', function () use ($notice) {
            echo $notice;
        });
    }

    private static function should_load_assets(): bool {
        global $post;
        if (!$post) {
            return false;
        }
        return has_shortcode($post->post_content, 'pc_genui_studio') ||
               has_blocks($post->post_content, 'pc-genui-studio/pc-genui-studio');
    }

    public function add_admin_menu(): void {
        add_options_page(
            esc_html__('PC GenUI Studio Settings', 'pc-genui-studio'),
            esc_html__('GenUI Studio', 'pc-genui-studio'),
            'manage_options',
            'pc-genui-studio',
            [$this, 'render_settings_page']
        );
    }

    public function register_settings(): void {
        register_setting('pc_genui_studio_settings_group', 'pc_genui_studio_settings', [
            'type' => 'array',
            'sanitize_callback' => [$this, 'sanitize_settings'],
            'default' => $this->default_config,
        ]);

        add_settings_section(
            'pc_genui_studio_general',
            esc_html__('General Settings', 'pc-genui-studio'),
            null,
            'pc-genui-studio'
        );

        add_settings_field(
            'theme',
            esc_html__('Default Theme', 'pc-genui-studio'),
            [$this, 'render_theme_field'],
            'pc-genui-studio',
            'pc_genui_studio_general'
        );

        add_settings_field(
            'spec_url',
            esc_html__('Default Spec URL', 'pc-genui-studio'),
            [$this, 'render_spec_url_field'],
            'pc-genui-studio',
            'pc_genui_studio_general'
        );

        add_settings_field(
            'streaming',
            esc_html__('Enable Streaming', 'pc-genui-studio'),
            [$this, 'render_streaming_field'],
            'pc-genui-studio',
            'pc_genui_studio_general'
        );

        add_settings_field(
            'offline',
            esc_html__('Enable Offline Support', 'pc-genui-studio'),
            [$this, 'render_offline_field'],
            'pc-genui-studio',
            'pc_genui_studio_general'
        );

        add_settings_field(
            'calm_mode',
            esc_html__('Enable Calm Mode', 'pc-genui-studio'),
            [$this, 'render_calm_mode_field'],
            'pc-genui-studio',
            'pc_genui_studio_general'
        );
    }

    public function sanitize_settings(array $input): array {
        $sanitized = [];
        $sanitized['theme'] = isset($input['theme']) && in_array($input['theme'], ['light', 'dark', 'high-contrast', 'auto'], true)
            ? $input['theme'] : 'auto';
        $sanitized['spec_url'] = isset($input['spec_url']) ? esc_url_raw($input['spec_url']) : '';
        $sanitized['streaming'] = !empty($input['streaming']);
        $sanitized['offline'] = !empty($input['offline']);
        $sanitized['calm_mode'] = !empty($input['calm_mode']);
        return $sanitized;
    }

    public function render_theme_field(): void {
        $options = get_option('pc_genui_studio_settings', $this->default_config);
        $themes = [
            'light' => esc_html__('Light', 'pc-genui-studio'),
            'dark' => esc_html__('Dark', 'pc-genui-studio'),
            'high-contrast' => esc_html__('High Contrast (AAA)', 'pc-genui-studio'),
            'auto' => esc_html__('Auto (System Preference)', 'pc-genui-studio'),
        ];
        ?>
        <select name="pc_genui_studio_settings[theme]" class="regular-text">
            <?php foreach ($themes as $value => $label): ?>
                <option value="<?php echo esc_attr($value); ?>" <?php selected($options['theme'], $value); ?>>
                    <?php echo esc_html($label); ?>
                </option>
            <?php endforeach; ?>
        </select>
        <p class="description"><?php esc_html_e('Default theme for all embedded studios.', 'pc-genui-studio'); ?></p>
        <?php
    }

    public function render_spec_url_field(): void {
        $options = get_option('pc_genui_studio_settings', $this->default_config);
        ?>
        <input type="url" name="pc_genui_studio_settings[spec_url]" value="<?php echo esc_attr($options['spec_url']); ?>" class="regular-text code" placeholder="<?php echo esc_attr(home_url('/wp-content/uploads/genui-spec.json')); ?>" />
        <p class="description"><?php esc_html_e('URL to a JSON spec file. Relative to WordPress uploads directory. Override per shortcode with spec_url attribute.', 'pc-genui-studio'); ?></p>
        <?php
    }

    public function render_streaming_field(): void {
        $options = get_option('pc_genui_studio_settings', $this->default_config);
        ?>
        <label>
            <input type="checkbox" name="pc_genui_studio_settings[streaming]" value="1" <?php checked($options['streaming']); ?> />
            <?php esc_html_e('Enable streaming mode for large specs', 'pc-genui-studio'); ?>
        </label>
        <p class="description"><?php esc_html_e('Loads spec components progressively via ReadableStream. Requires server support.', 'pc-genui-studio'); ?></p>
        <?php
    }

    public function render_offline_field(): void {
        $options = get_option('pc_genui_studio_settings', $this->default_config);
        ?>
        <label>
            <input type="checkbox" name="pc_genui_studio_settings[offline]" value="1" <?php checked($options['offline']); ?> />
            <?php esc_html_e('Enable offline support via Service Worker', 'pc-genui-studio'); ?>
        </label>
        <p class="description"><?php esc_html_e('Caches the SPA for offline use. Requires HTTPS.', 'pc-genui-studio'); ?></p>
        <?php
    }

    public function render_calm_mode_field(): void {
        $options = get_option('pc_genui_studio_settings', $this->default_config);
        ?>
        <label>
            <input type="checkbox" name="pc_genui_studio_settings[calm_mode]" value="1" <?php checked($options['calm_mode']); ?> />
            <?php esc_html_e('Enable Calm Mode (reduced motion, softer colors)', 'pc-genui-studio'); ?>
        </label>
        <p class="description"><?php esc_html_e('Reduces animations and uses a calmer color palette for accessibility.', 'pc-genui-studio'); ?></p>
        <?php
    }

    public function render_settings_page(): void {
        ?>
        <div class="wrap pc-genui-studio-admin">
            <h1><?php esc_html_e('PyCentric Generative UI Studio Settings', 'pc-genui-studio'); ?></h1>
            <form method="post" action="options.php">
                <?php
                settings_fields('pc_genui_studio_settings_group');
                do_settings_sections('pc-genui-studio');
                submit_button();
                ?>
            </form>

            <hr class="wp-header-end" />

            <h2><?php esc_html_e('Usage', 'pc-genui-studio'); ?></h2>
            <div class="pc-genui-docs">
                <h3><?php esc_html_e('Shortcode', 'pc-genui-studio'); ?></h3>
                <pre><code>[pc_genui_studio theme="auto" spec_url="" streaming="false" offline="true" calm_mode="false"]</code></pre>

                <h3><?php esc_html_e('Attributes', 'pc-genui-studio'); ?></h3>
                <table class="widefat fixed striped">
                    <thead>
                        <tr>
                            <th><?php esc_html_e('Attribute', 'pc-genui-studio'); ?></th>
                            <th><?php esc_html_e('Values', 'pc-genui-studio'); ?></th>
                            <th><?php esc_html_e('Description', 'pc-genui-studio'); ?></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><code>theme</code></td>
                            <td><code>light</code>, <code>dark</code>, <code>high-contrast</code>, <code>auto</code></td>
                            <td><?php esc_html_e('Color theme. Default: auto (system preference).', 'pc-genui-studio'); ?></td>
                        </tr>
                        <tr>
                            <td><code>spec_url</code></td>
                            <td>URL</td>
                            <td><?php esc_html_e('Path to JSON spec file relative to site root or uploads.', 'pc-genui-studio'); ?></td>
                        </tr>
                        <tr>
                            <td><code>streaming</code></td>
                            <td><code>true</code>, <code>false</code></td>
                            <td><?php esc_html_e('Enable progressive streaming. Default: false.', 'pc-genui-studio'); ?></td>
                        </tr>
                        <tr>
                            <td><code>offline</code></td>
                            <td><code>true</code>, <code>false</code></td>
                            <td><?php esc_html_e('Enable Service Worker offline caching. Default: true.', 'pc-genui-studio'); ?></td>
                        </tr>
                        <tr>
                            <td><code>calm_mode</code></td>
                            <td><code>true</code>, <code>false</code></td>
                            <td><?php esc_html_e('Reduce motion and use calmer palette. Default: false.', 'pc-genui-studio'); ?></td>
                        </tr>
                        <tr>
                            <td><code>spec</code></td>
                            <td>JSON string</td>
                            <td><?php esc_html_e('Inline spec JSON (escaped). Overrides spec_url.', 'pc-genui-studio'); ?></td>
                        </tr>
                    </tbody>
                </table>

                <h3><?php esc_html_e('Spec File Example', 'pc-genui-studio'); ?></h3>
                <p><?php esc_html_e('Upload a JSON file to your Media Library and reference it:', 'pc-genui-studio'); ?></p>
                <pre><code>[pc_genui_studio spec_url="/wp-content/uploads/2024/01/my-spec.json"]</code></pre>

                <h3><?php esc_html_e('Spec Schema', 'pc-genui-studio'); ?></h3>
                <pre><code>{
  "version": 1,
  "tokens": {
    "colors": { "--color-primary": "#1e3a5f" },
    "spacing": { "--spacing-md": "16px" },
    "radius": { "--radius-md": "8px" },
    "font": { "--font-sans": "system-ui, sans-serif" }
  },
  "components": [
    { "id": "calc1", "type": "calculator", "layout": "full", "title": "Loan Calculator", "schema": {...} },
    { "id": "quote1", "type": "quote-table", "layout": "full", "title": "Quote", "schema": {...} },
    { "id": "chart1", "type": "chart", "layout": "full", "title": "Revenue", "schema": {...} },
    { "id": "kpi1", "type": "kpi-card", "layout": "card", "title": "Revenue", "schema": {...} }
  ]
}</code></pre>
            </div>
        </div>
        <?php
    }

    public function add_settings_link(array $links): array {
        $settings_link = '<a href="' . esc_url(admin_url('options-general.php?page=pc-genui-studio')) . '">' .
            esc_html__('Settings', 'pc-genui-studio') . '</a>';
        array_unshift($links, $settings_link);
        return $links;
    }
}

PC_GenUI_Studio::instance();

function pc_genui_studio_shortcode(array $atts = [], string $content = ''): string {
    return PC_GenUI_Studio::instance()->render_shortcode($atts, $content);
}

add_shortcode('pc_genui_studio', 'pc_genui_studio_shortcode');

if (defined('WP_CLI') && WP_CLI && class_exists('WP_CLI')) {
    class PC_GenUI_Studio_CLI {
        public function build($args, $assoc_args) {
            $plugin_dir = PC_GENUI_STUDIO_PLUGIN_DIR;
            $source_dir = dirname($plugin_dir) . '/../dist';
            $assets_dir = PC_GENUI_STUDIO_ASSETS_DIR;

            if (!is_dir($source_dir)) {
                WP_CLI::error('Build directory not found. Run "bun run build" in the project root first.');
            }

            if (!is_dir($assets_dir)) {
                mkdir($assets_dir, 0755, true);
            }

            $files = [
                'index.js' => 'index.js',
                'style.css' => 'style.css',
            ];

            foreach ($files as $src => $dest) {
                $src_path = $source_dir . '/' . $src;
                $dest_path = $assets_dir . $dest;
                if (file_exists($src_path)) {
                    copy($src_path, $dest_path);
                    WP_CLI::success("Copied $src to $dest");
                } else {
                    WP_CLI::warning("Source file not found: $src_path");
                }
            }

            WP_CLI::success('Assets deployed to plugin.');
        }

        public function validate_spec($args, $assoc_args) {
            $file = $args[0] ?? '';
            if (empty($file) || !file_exists($file)) {
                WP_CLI::error('Spec file not found.');
            }

            $content = file_get_contents($file);
            $spec = json_decode($content, true);

            if (json_last_error() !== JSON_ERROR_NONE) {
                WP_CLI::error('Invalid JSON: ' . json_last_error_msg());
            }

            if (!isset($spec['version']) || !isset($spec['components']) || !isset($spec['tokens'])) {
                WP_CLI::error('Spec missing required fields: version, components, tokens');
            }

            WP_CLI::success('Spec is valid. Components: ' . count($spec['components']));
        }
    }

    WP_CLI::add_command('pc-genui-studio', 'PC_GenUI_Studio_CLI');
}