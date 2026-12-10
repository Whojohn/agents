<template>
  <header class="header">
    <span class="logo">Acme</span>
    <nav class="links">
      <a class="link active" href="#home">Home</a>
      <a class="link" href="#products">Products</a>
      <a class="link" href="#pricing">Pricing</a>
      <a class="link" href="#about">About</a>
    </nav>
  </header>
</template>

<style scoped>
.header { display: flex; align-items: center; gap: 24px; padding: 12px 24px; background: #1f2937; color: #fff; }
.logo { font-weight: 700; font-size: 20px; }
.links { display: flex; gap: 16px; }
.link { color: #d1d5db; text-decoration: none; }
.active { color: #fff; border-bottom: 2px solid #60a5fa; }
</style>
