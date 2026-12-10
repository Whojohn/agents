import styled from 'styled-components';

const FooterBox = styled.footer`padding: 16px 24px; background: #f3f4f6; border-top: 1px solid #e5e7eb;`;
const Card = styled.div`padding: 12px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; max-width: 320px;`;
const CardTitle = styled.h3`margin: 0 0 4px; font-size: 16px;`;
const CardBody = styled.p`margin: 0; color: #4b5563;`;
const Copy = styled.small`display: block; margin-top: 8px; color: #6b7280;`;

export default function Footer() {
  return (
    <FooterBox>
      <Card>
        <CardTitle>Status</CardTitle>
        <CardBody>All systems operational.</CardBody>
      </Card>
      <Copy>© Acme Inc.</Copy>
    </FooterBox>
  );
}
