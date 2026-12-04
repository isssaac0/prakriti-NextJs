import Recipes from '../../views/Recipes';
import { Gate } from '../../components/AppShell';

export default function RecipesPage() {
  return (
    <Gate>
      <Recipes />
    </Gate>
  );
}
