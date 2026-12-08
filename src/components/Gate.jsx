'use client';
import { Link } from '../router';
import { useStore } from '../store';

export default function Gate({ children }) {
  const user = useStore((s) => s.user); const logout = useStore((s) => s.logout);
  if (!user || user.role === 'customer') return children;
  return (
    <div className="page wrap blocked"><span>🔒</span><h1 className="h2">This area is for customers</h1>
      <p className="lead">You are signed in as a <b>{user.role}</b>. Buying, Food Clubs, subscriptions and rewards are only available to customer accounts — your tools live in your dashboard.</p>
      <div className="row-btns"><Link to="/dashboard" className="btn btn-dark"><span className="btn-fill" /><span className="btn-txt">Go to my dashboard →</span></Link><button className="link" onClick={logout}>Sign out &amp; switch account</button></div></div>
  );
}
