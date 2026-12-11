<template>
  <!-- Placeholder for the portfolio home page. The real portfolio keeps its own pages; the layer only adds routes. -->
  <section class="section">
    <div class="container-page">
      <span class="eyebrow">Portfolio (playground)</span>
      <h1 class="section-title">Nheb Panha</h1>
      <p class="section-lead">
        This page stands in for the portfolio home. The skills registry is added by the layer in
        <code class="font-mono text-sm">packages/web</code> without touching the portfolio's own routes.
      </p>
      <div class="mt-8 flex flex-wrap gap-3">
        <NuxtLink to="/skills" class="btn-primary">Open the skills registry</NuxtLink>
        <NuxtLink to="/docs" class="btn-secondary">Docs</NuxtLink>
      </div>
    </div>
  </section>
</template>
