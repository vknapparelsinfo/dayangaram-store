import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../api';
import { StarIcon } from '../../components/TitleArt';
import { usePageMeta } from '../../hooks/usePageMeta';
import type { CertificateVerifyResponse } from '../../types/domain';

export const VerifyPage: React.FC = () => {
  const { code } = useParams();
  usePageMeta({
    title: 'Verify a Tee — Dayangaram',
    description: 'Verify the authenticity of a numbered Dayangaram Limited Edition tee.',
    path: code ? `/verify/${encodeURIComponent(code)}` : '/verify',
    noIndex: true,
  });
  const [inputCode, setInputCode] = useState(code ?? '');
  const [result, setResult] = useState<CertificateVerifyResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const runVerify = async (target: string) => {
    if (!target.trim()) return;
    setLoading(true);
    try {
      const res = await api.verifyCertificate(target);
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (code) {
      setInputCode(code);
      void runVerify(code);
    }
  }, [code]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runVerify(inputCode);
  };

  return (
    <section className="page paper">
      <div className="content">
        <h1>Verify a tee</h1>
        <p>
          Enter a four-digit Limited Edition number (e.g. 0042) or scan the QR on the hologram.
        </p>
        <form id="certificate" onSubmit={handleSubmit}>
          <label>
            Piece number or certificate code
            <input
              name="serial"
              required
              placeholder="0042"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
            />
          </label>
          <button type="submit" className="cta dark wide" disabled={loading}>
            {loading ? 'Checking…' : 'Check certificate'}
          </button>
        </form>

        <div id="result" aria-live="polite" style={{ marginTop: '1.5rem' }}>
          {result && result.status === 'genuine' && (
            <div className="cert">
              <StarIcon />
              <h3>Genuine piece</h3>
              <p>Dayangaram · Limited Edition</p>
              <h2>No. {result.displayNumber}</h2>
              <p>
                {result.ownerInitials} · Registered {result.registeredDate}
              </p>
              <small>Verified against official Dayangaram registry</small>
            </div>
          )}
          {result && result.status === 'unsold' && (
            <div className="dg-alert" role="status">
              <strong>No. {result.displayNumber}</strong> — This piece doesn&apos;t exist.
            </div>
          )}
          {result && result.status === 'invalid' && (
            <div className="dg-alert" role="alert">
              Invalid certificate
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
