<main class="content">
  <h1 class="title">Orders</h1>
  <div class="actions">
    <button type="button" class="primary" data-testid="btn-new">New order</button>
    <button type="button" class="secondary" data-testid="btn-export">Export</button>
    <button type="button" class="danger" data-testid="btn-delete">Delete</button>
  </div>
</main>

<style>
  .content {
    flex: 1;
    padding: 24px;
  }
  .title {
    margin: 0 0 16px;
    font-size: 24px;
  }
  .actions {
    display: flex;
    gap: 8px;
  }
  .primary {
    padding: 8px 14px;
    border: 0;
    border-radius: 4px;
    background-color: #2563eb;
    color: #ffffff;
  }
  .secondary {
    padding: 8px 14px;
    border: 1px solid #d1d5db;
    border-radius: 4px;
    background-color: #ffffff;
    color: #111827;
  }
  .danger {
    padding: 8px 14px;
    border: 0;
    border-radius: 4px;
    background-color: #dc2626;
    color: #ffffff;
  }
</style>
