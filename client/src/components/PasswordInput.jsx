import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Password input with an inline show/hide visibility toggle button.
 */
export default function PasswordInput({ className = '', ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-field">
      <input
        className={`form-control ${className}`.trim()}
        type={visible ? 'text' : 'password'}
        {...props}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
