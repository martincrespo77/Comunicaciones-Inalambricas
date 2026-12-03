import { render, screen } from '@testing-library/react';
import App from './App';

describe('App (scaffold)', () => {
  it('renderiza el título del proyecto', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /Operación Espectro — FIE/i })).toBeInTheDocument();
  });
});
