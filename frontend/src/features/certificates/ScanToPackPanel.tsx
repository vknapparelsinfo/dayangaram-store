import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { api } from '../../api';
import type { ScanValidationResponse } from '../../types/domain';

export const ScanToPackPanel: React.FC<{ onPacked?: () => void }> = ({ onPacked }) => {
  const [orderId, setOrderId] = useState('');
  const [stickerCode, setStickerCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [scanTarget, setScanTarget] = useState<'order' | 'sticker'>('order');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [validation, setValidation] = useState<ScanValidationResponse | null>(null);
  const [packing, setPacking] = useState(false);
  const [packResult, setPackResult] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);

  const stopCamera = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async (target: 'order' | 'sticker') => {
    setCameraError(null);
    setScanTarget(target);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera is not supported in this browser or requires HTTPS.');
      return;
    }
    setCameraActive(true);
    try {
      const reader = new BrowserMultiFormatReader();
      const devices = await BrowserMultiFormatReader.listVideoInputDevices();
      if (!devices.length) {
        setCameraError('No camera device found.');
        setCameraActive(false);
        return;
      }
      const rear = devices.find((d) => /back|rear|environment/i.test(d.label)) ?? devices[0];
      const controls = await reader.decodeFromVideoDevice(
        rear.deviceId,
        videoRef.current!,
        (result) => {
          if (result) {
            const text = result.getText().trim();
            if (target === 'order') setOrderId(text);
            else setStickerCode(text);
            stopCamera();
          }
        }
      );
      controlsRef.current = controls;
    } catch (err) {
      setCameraError(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow camera access or use approved manual entry.'
          : 'Unable to start camera scanner.'
      );
      setCameraActive(false);
    }
  };

  const handleValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPackResult(null);
    const res = await api.validateScan(orderId, stickerCode);
    setValidation(res);
  };

  const handleConfirmPack = async () => {
    if (!validation?.valid || packing) return;
    setPacking(true);
    try {
      const res = await api.confirmPack(orderId, stickerCode);
      setPackResult(`Order ${res.orderId} marked packed.`);
      setValidation(null);
      setOrderId('');
      setStickerCode('');
      onPacked?.();
    } catch (err) {
      setPackResult(err instanceof Error ? err.message : 'Unable to mark packed.');
    } finally {
      setPacking(false);
    }
  };

  return (
    <div className="staff-card">
      <h2>Scan-to-Pack</h2>
      <p className="staff-muted">
        Step 1: Scan order slip → Step 2: Scan hologram sticker → Server validates match before packing.
      </p>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <button
          type="button"
          className="staff-btn-primary"
          onClick={() => startCamera('order')}
        >
          Start scan (Order slip)
        </button>
        <button
          type="button"
          className="staff-btn-ghost"
          onClick={() => startCamera('sticker')}
        >
          Start scan (Hologram sticker)
        </button>
        {cameraActive && (
          <button type="button" className="staff-btn-ghost" onClick={stopCamera}>
            Stop camera
          </button>
        )}
      </div>

      {cameraError && (
        <p className="staff-err" role="alert">
          {cameraError}
        </p>
      )}

      {cameraActive && (
        <div style={{ marginBottom: '1rem' }}>
          <p className="staff-muted">Scanning for: {scanTarget === 'order' ? 'Order slip' : 'Hologram sticker'}</p>
          <video
            ref={videoRef}
            style={{ width: '100%', maxWidth: 360, borderRadius: 8, background: '#000' }}
            muted
            playsInline
          />
        </div>
      )}

      <form onSubmit={handleValidate} style={{ display: 'grid', gap: '0.75rem', maxWidth: 420 }}>
        <label>
          Order ID (Step 1)
          <input
            type="text"
            required
            placeholder="DG-8B12E4D0"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            style={{ width: '100%', minHeight: 44, padding: '0.5rem', marginTop: 4 }}
          />
        </label>
        <label>
          Hologram Sticker Code (Step 2)
          <input
            type="text"
            required
            placeholder="HOLO-0184-M2"
            value={stickerCode}
            onChange={(e) => setStickerCode(e.target.value)}
            style={{ width: '100%', minHeight: 44, padding: '0.5rem', marginTop: 4 }}
          />
        </label>
        <button type="submit" className="staff-btn-primary">
          Validate match
        </button>
      </form>

      {validation && (
        <div
          className={validation.valid ? 'scan-match' : 'scan-mismatch'}
          role="alert"
          style={{ marginTop: '1rem' }}
        >
          <p style={{ margin: 0 }}>{validation.message}</p>
          {validation.valid && (
            <button
              type="button"
              className="staff-btn-primary"
              style={{ marginTop: '0.75rem' }}
              disabled={packing}
              onClick={handleConfirmPack}
            >
              {packing ? 'Saving…' : 'Confirm & Mark Packed'}
            </button>
          )}
        </div>
      )}

      {packResult && (
        <p style={{ marginTop: '0.75rem', fontWeight: 600 }} role="status">
          {packResult}
        </p>
      )}
    </div>
  );
};
