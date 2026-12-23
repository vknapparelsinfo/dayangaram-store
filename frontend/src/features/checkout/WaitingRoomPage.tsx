import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { useCartStore } from '../cart/cartStore';

export const WaitingRoomPage: React.FC = () => {
  const navigate = useNavigate();
  const setAdmissionPass = useCartStore((s) => s.setAdmissionPass);

  const [ticket, setTicket] = useState<string | null>(null);
  const [position, setPosition] = useState<number | null>(null);
  const [status, setStatus] = useState<'joining' | 'waiting' | 'admitted' | 'expired' | 'error'>('joining');
  const [retrySeconds, setRetrySeconds] = useState(2);

  useEffect(() => {
    let active = true;
    api
      .joinQueue('turnstile-verified-token')
      .then((res) => {
        if (!active) return;
        if (res.admitted && res.admissionPass) {
          setAdmissionPass(res.admissionPass);
          setStatus('admitted');
          navigate('/checkout', { replace: true });
          return;
        }
        setTicket(res.ticket);
        setPosition(res.position);
        setRetrySeconds(res.retryAfterSeconds || 2);
        setStatus('waiting');
      })
      .catch(() => {
        if (active) setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [navigate, setAdmissionPass]);

  useEffect(() => {
    if (status !== 'waiting' || !ticket) return;
    const timer = setInterval(async () => {
      try {
        const res = await api.getQueueStatus(ticket);
        setPosition(res.position);
        if (res.status === 'admitted' && res.admissionPass) {
          setAdmissionPass(res.admissionPass);
          setStatus('admitted');
          navigate('/checkout', { replace: true });
        } else if (res.status === 'expired') {
          setStatus('expired');
        }
      } catch {
        // Keep waiting; transient poll error
      }
    }, retrySeconds * 1000);
    return () => clearInterval(timer);
  }, [status, ticket, retrySeconds, navigate, setAdmissionPass]);

  return (
    <section className="page paper">
      <div className="content">
        <h1>Waiting room</h1>
        {status === 'joining' && <p>Joining queue…</p>}
        {status === 'waiting' && (
          <>
            <p>High demand · Your server-assigned place in line</p>
            <h2 id="place">{position ?? '—'}</h2>
            <p>Checkout opens automatically when it’s your turn. Keep this tab open.</p>
          </>
        )}
        {status === 'expired' && (
          <>
            <p>Your queue pass expired. Rejoin to get a fresh place in line.</p>
            <button
              type="button"
              className="cta dark"
              onClick={() => window.location.reload()}
            >
              Rejoin queue
            </button>
          </>
        )}
        {status === 'error' && (
          <>
            <p>Unable to reach the waiting room right now.</p>
            <button type="button" className="cta dark" onClick={() => window.location.reload()}>
              Retry
            </button>
          </>
        )}
        <p style={{ marginTop: '1.5rem' }}>
          <Link to="/drop" className="under">
            Back to the drop
          </Link>
        </p>
      </div>
    </section>
  );
};
