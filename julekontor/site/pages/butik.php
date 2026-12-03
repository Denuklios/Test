<?php
/* Shop. Mit ?b=1 der Bereich Bastelzubehör (feste Gruppen zum Filtern, Bastelsets oben). */
$rows = web_product_rows();
$isSupply = fn($r) => (string)$r['supply_group'] !== '';
$isKit = fn($r) => (bool)$r['web_kit'];
$supplyRows = array_filter($rows, fn($r) => $isSupply($r) || $isKit($r));
$b = !empty($_GET['b']) && $supplyRows;

if ($b) {
    $g = (string)($_GET['g'] ?? '');
    $kits = array_filter($supplyRows, $isKit);
    $parts = array_filter($supplyRows, fn($r) => $isSupply($r) && !$isKit($r));
    $present = [];
    foreach ($parts as $r) $present[$r['supply_group']] = true;
    $groups = array_filter(SUPPLY_GROUPS, fn($k) => isset($present[$k]), ARRAY_FILTER_USE_KEY);
    if ($g !== 'sets' && !isset($groups[$g])) $g = '';
    if ($g === 'sets' && !$kits) $g = '';
    $card = fn(array $list) => array_map(fn($r) => web_product($r, $LANG), $list);
    site_head(t('supplies.title'), 'butik', t('supplies.lead'));
    page_banner(t('supplies.eyebrow'), t('supplies.title'), t('supplies.lead'), slot_img('bastel'), true);
    ?>
<section class="sec sec-paper sec-tight">
  <div class="wrap">
    <nav class="filter reveal" aria-label="<?= e('supplies.title') ?>">
      <a href="<?= h(url('butik', ['b' => 1])) ?>"<?= $g === '' ? ' class="on"' : '' ?>><?= e('shop.all') ?></a>
      <?php if ($kits): ?><a href="<?= h(url('butik', ['b' => 1, 'g' => 'sets'])) ?>"<?= $g === 'sets' ? ' class="on"' : '' ?>><?= e('supplies.sets') ?></a><?php endif; ?>
      <?php foreach ($groups as $k => $_): ?><a href="<?= h(url('butik', ['b' => 1, 'g' => $k])) ?>"<?= $g === $k ? ' class="on"' : '' ?>><?= h(supply_group_name($k, $LANG)) ?></a><?php endforeach; ?>
    </nav>
    <?php if (($g === '' || $g === 'sets') && $kits): ?>
      <header class="sub-head reveal"><h2><?= e('supplies.sets') ?></h2><p><?= e('supplies.setsLead') ?></p></header>
      <div class="shelf"><?php foreach ($card($kits) as $p) product_card($p); ?></div>
    <?php endif; ?>
    <?php if ($g !== 'sets'):
        $list = $g === '' ? $parts : array_filter($parts, fn($r) => $r['supply_group'] === $g); ?>
      <?php if ($g === '' && $kits && $list): ?><header class="sub-head reveal"><h2><?= e('supplies.single') ?></h2></header><?php endif; ?>
      <?php if ($list): ?><div class="shelf"><?php foreach ($card($list) as $p) product_card($p); ?></div>
      <?php elseif (!$kits || $g !== ''): ?><p class="empty-note reveal"><?= e('shop.empty') ?></p><?php endif; ?>
    <?php endif; ?>
    <p class="center reveal" style="margin-top:36px"><a class="more" href="<?= h(url('butik')) ?>">← <?= e('supplies.back') ?></a></p>
  </div>
</section>
<?php
    site_foot(['page' => 'butik']);
    return;
}

/* normaler Shop: alles außer dem Bastelzubehör (das hat oben seinen eigenen Bereich) */
$main = array_filter($rows, fn($r) => !$isSupply($r));
$cats = [];
foreach ($main as $r) if ($r['category_id']) $cats[(int)$r['category_id']] = $r['category'];
asort($cats);
$k = (int)($_GET['k'] ?? 0);
if (!isset($cats[$k])) $k = 0;
$list = array_map(fn($r) => web_product($r, $LANG), $k ? array_filter($main, fn($r) => (int)$r['category_id'] === $k) : $main);
site_head(t('shop.title'), 'butik', t('shop.lead'));
page_banner(t('shop.eyebrow'), t('shop.title'), t('shop.lead'), slot_img('butik-inde'), true);
?>
<section class="sec sec-paper sec-tight">
  <div class="wrap">
    <?php if ($supplyRows): ?>
    <a class="supplies supplies-shop reveal" href="<?= h(url('butik', ['b' => 1])) ?>">
      <img src="<?= h(slot_img('bastel')) ?>" alt="" loading="lazy" width="1792" height="592">
      <span class="supplies-card"><span class="eyebrow"><?= e('supplies.eyebrow') ?></span><strong><?= e('supplies.title') ?></strong><span><?= e('supplies.text') ?></span><span class="btn btn-small"><?= e('supplies.cta') ?></span></span>
    </a>
    <?php endif; ?>
    <?php if (count($cats) > 1): ?>
    <nav class="filter reveal" aria-label="<?= e('shop.title') ?>">
      <a href="<?= h(url('butik')) ?>"<?= !$k ? ' class="on"' : '' ?>><?= e('shop.all') ?></a>
      <?php foreach ($cats as $id => $name): ?><a href="<?= h(url('butik', ['k' => $id])) ?>"<?= $k === $id ? ' class="on"' : '' ?>><?= h($name) ?></a><?php endforeach; ?>
    </nav>
    <?php endif; ?>
    <?php if ($list): ?><div class="shelf"><?php foreach ($list as $p) product_card($p); ?></div>
    <?php elseif (!$supplyRows): ?><p class="empty-note reveal"><?= e('shop.empty') ?></p><?php endif; ?>
  </div>
</section>
<?php site_foot(['page' => 'butik']);
