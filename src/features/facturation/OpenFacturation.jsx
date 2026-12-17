import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { PageLoader } from '@/components/ui/Spinner';
import { api } from '@/lib/http';

/** Ouvre une page de Facturation déjà connecté : le serveur donne un lien à usage unique, valable 60 s. */
export default function OpenFacturation() {
  const { page } = useParams();
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api('/admin/facturation-sso', { method: 'POST' })
      // replace : le bouton Précédent revient à la page d'avant, pas sur ce lien
      .then(({ url }) => { if (alive) window.location.replace(`${url}&to=${encodeURIComponent(page)}`); })
      .catch((e) => { if (alive) setError(e.message); });
    return () => { alive = false; };
  }, [page]);

  if (!error) return <PageLoader />;
  return (
    <div className="mx-auto max-w-md space-y-4 py-14">
      <Alert tone="bad">{error}</Alert>
      <Button as={Link} to="/" variant="secondary">Tableau de bord</Button>
    </div>
  );
}
