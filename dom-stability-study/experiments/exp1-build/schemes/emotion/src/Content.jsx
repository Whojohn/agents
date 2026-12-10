import { css } from '@emotion/react';

const section = css`padding: 24px;`;
const title = css`font-size: 24px; margin: 0 0 16px;`;
const actions = css`display: flex; gap: 8px;`;
const btn = css`padding: 6px 14px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; cursor: pointer;`;
const primary = css`background: #2563eb; border-color: #2563eb; color: #fff;`;
const danger = css`background: #dc2626; border-color: #dc2626; color: #fff;`;

export default function Content() {
  return (
    <section css={section}>
      <h1 css={title}>Dashboard</h1>
      <div css={actions}>
        <button css={[btn, primary]} type="button">Save</button>
        <button css={btn} type="button">Cancel</button>
        <button css={[btn, danger]} type="button">Delete</button>
      </div>
    </section>
  );
}
