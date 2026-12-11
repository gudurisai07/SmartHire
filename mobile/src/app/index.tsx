import { Redirect } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';
import { LoadingState } from '@/components/ui';

export default function IndexRoute() {
  const { session, loading } = useAuth();
  if (loading) return <LoadingState />;
  if (!session) return <Redirect href="/login" />;
  if (session.role === 'RECRUITER') return <Redirect href="/(recruiter)" />;
  if (session.role === 'ADMIN') return <Redirect href="/admin" />;
  return <Redirect href="/(candidate)" />;
}
