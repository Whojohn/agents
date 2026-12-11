import styled from 'styled-components';

const Main = styled.main`
  flex: 1;
  padding: 24px;
`;
const Title = styled.h1`
  margin: 0 0 16px;
  font-size: 24px;
`;
const Actions = styled.div`
  display: flex;
  gap: 8px;
`;
const Primary = styled.button`
  padding: 8px 14px;
  border: 0;
  border-radius: 4px;
  background-color: #2563eb;
  color: #ffffff;
`;
const Secondary = styled.button`
  padding: 8px 14px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background-color: #ffffff;
  color: #111827;
`;
const Danger = styled.button`
  padding: 8px 14px;
  border: 0;
  border-radius: 4px;
  background-color: #dc2626;
  color: #ffffff;
`;

export default function Content() {
  return (
    <Main>
      <Title>Orders</Title>
      <Actions>
        <Primary type="button" data-testid="btn-new">New order</Primary>
        <Secondary type="button" data-testid="btn-export">Export</Secondary>
        <Danger type="button" data-testid="btn-delete">Delete</Danger>
      </Actions>
    </Main>
  );
}
