import { Gate } from '../../components/AppShell';
import Checkout from '../../views/Checkout';

export default function CheckoutPage() {
  return (
    <Gate>
      <Checkout />
    </Gate>
  );
}
