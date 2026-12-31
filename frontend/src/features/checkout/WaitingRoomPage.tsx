import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { ENV } from '../../config';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useCartStore } from '../cart/cartStore';
import { TurnstileWidget } from './TurnstileWidget';

export const WaitingRoomPage: React.FC = () => {
  usePageMeta({
    title: 'Waiting Room — Dayangaram',
    description: 'Queue waiting room for official Dayangaram pre-booking checkout.',
    path: '/waiting-room',
    noIndex: true,
  });
  const navigate = useNavigate();
  const setAdmissionPass = useCartStore((s) => s.setAdmissionPass);

  const [ticket, setTicket] = useState<string | null>(null);
  const [position, setPosition] = useState<number | null>(null);
  const [status, setStatus] = useState<'joining' | 'waiting' | 'admitted' | 'expired' | 'error'>('joining');
  const [retrySeconds, setRetrySeconds] = useState(2);
  const [challengeAttempt, setChallengeAttempt] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState(
    ENV.apiMode === 'mock' ? 'mock-turnstile-token' : ''
  );

  useEffect(() => {
    if (ENV.apiMode === 'live' && !turnstileToken) return;
    let active = true;
    api
      .joinQueue(ENV.apiMode === 'mock' ? 'mock-turnstile-token' : turnstileToken)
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
        if (active) {
          // A failed queue request may have consumed this single-use token.
          if (ENV.apiMode === 'live') {
            setTurnstileToken('');
            setChallengeAttempt((attempt) => attempt + 1);
          }
          setStatus('error');
        }
      });

    return () => {
      active = false;
    };
  }, [navigate, setAdmissionPass, turnstileToken]);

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
        <TurnstileWidget key={challengeAttempt} onToken={setTurnstileToken} />
        {status === 'joining' && (
          <p>
            {ENV.apiMode === 'live' && !turnstileToken
              ? 'Complete the security check above to join the queue.'
              : 'Joining queue…'}
          </p>
        )}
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
