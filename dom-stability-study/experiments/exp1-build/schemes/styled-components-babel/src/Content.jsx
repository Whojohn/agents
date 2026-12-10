import styled from 'styled-components';

const Section = styled.section`padding: 24px;`;
const Title = styled.h1`font-size: 24px; margin: 0 0 16px;`;
const Actions = styled.div`display: flex; gap: 8px;`;
const Btn = styled.button`
  padding: 6px 14px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; cursor: pointer;
  ${(p) => p.$variant === 'primary' && 'background: #2563eb; border-color: #2563eb; color: #fff;'}
  ${(p) => p.$variant === 'danger' && 'background: #dc2626; border-color: #dc2626; color: #fff;'}
`;

export default function Content() {
  return (
    <Section>
      <Title>Dashboard</Title>
      <Actions>
        <Btn $variant="primary" type="button">Save</Btn>
        <Btn type="button">Cancel</Btn>
        <Btn $variant="danger" type="button">Delete</Btn>
      </Actions>
    </Section>
  );
}
