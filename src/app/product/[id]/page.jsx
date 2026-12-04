import Product from '../../../views/Product';
import { Gate } from '../../../components/AppShell';

export default function ProductPage() {
  return (
    <Gate>
      <Product />
    </Gate>
  );
}
