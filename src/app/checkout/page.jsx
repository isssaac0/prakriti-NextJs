import Checkout from '../../views/Checkout';
import { Gate } from '../../components/AppShell';

export default function CheckoutPage() {
  return (
    <Gate>
      <Checkout />
    </Gate>
  );
}
