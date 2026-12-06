import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { Button, Card } from '../../components/ui';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <Card className="max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-900 text-emerald-400">
          <Activity className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-3xl font-bold text-slate-900">404</h1>
        <p className="mt-1 text-sm text-slate-600">
          The MediCare page you requested could not be found.
        </p>
        <Link to="/" className="mt-6 inline-block">
          <Button>Return Home</Button>
        </Link>
      </Card>
    </div>
  );
}
