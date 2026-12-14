import React, { useState } from 'react';

interface ResetModalProps {
  onConfirmReset: () => void;
  onClose: () => void;
}

export const ResetModal: React.FC<ResetModalProps> = ({
  onConfirmReset,
  onClose,
}) => {
  const [numA] = useState(() => Math.floor(Math.random() * 5) + 2);
  const [numB] = useState(() => Math.floor(Math.random() * 5) + 1);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parseInt(answer.trim(), 10) === numA + numB) {
      onConfirmReset();
    } else {
      setError(true);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card reset-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-icon">🔄</span>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="math-form">
          <div className="math-question">
            {numA} + {numB} = ?
          </div>
          <input
            type="number"
            inputMode="numeric"
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              setError(false);
            }}
            placeholder="?"
            className={`math-input ${error ? 'input-shake' : ''}`}
            autoFocus
          />
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose} aria-label="Cancel">
              ✕
            </button>
            <button type="submit" className="btn-danger" aria-label="Confirm">
              ✓
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
