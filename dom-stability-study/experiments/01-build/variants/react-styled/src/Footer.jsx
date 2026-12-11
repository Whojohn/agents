import styled from 'styled-components';

const Wrapper = styled.footer`
  padding: 12px 16px;
  background-color: #f3f4f6;
  border-top: 1px solid #e5e7eb;
`;
const Text = styled.p`
  margin: 0;
  font-size: 12px;
  color: #6b7280;
`;

export default function Footer() {
  return (
    <Wrapper>
      <Text>© 2026 Acme Inc.</Text>
    </Wrapper>
  );
}
