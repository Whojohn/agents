import { css } from '@emotion/react';

const footer = css`padding: 16px 24px; background: #f3f4f6; border-top: 1px solid #e5e7eb;`;
const card = css`padding: 12px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; max-width: 320px;`;
const cardTitle = css`margin: 0 0 4px; font-size: 16px;`;
const cardBody = css`margin: 0; color: #4b5563;`;
const copy = css`display: block; margin-top: 8px; color: #6b7280;`;

export default function Footer() {
  return (
    <footer css={footer}>
      <div css={card}>
        <h3 css={cardTitle}>Status</h3>
        <p css={cardBody}>All systems operational.</p>
      </div>
      <small css={copy}>© Acme Inc.</small>
    </footer>
  );
}
