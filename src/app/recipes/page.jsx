import { Gate } from '../../components/AppShell';
import Recipes from '../../views/Recipes';

export default function RecipesPage() {
  return (
    <Gate>
      <Recipes />
    </Gate>
  );
}
