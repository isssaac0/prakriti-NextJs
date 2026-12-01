import { Gate } from '../../../components/AppShell';
import Product from '../../../views/Product';

export default function ProductPage() {
  return (
    <Gate>
      <Product />
    </Gate>
  );
}
