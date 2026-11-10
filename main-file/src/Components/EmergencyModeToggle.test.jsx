import { fireEvent, render, screen } from '@testing-library/react';
import EmergencyModeToggle from './EmergencyModeToggle.jsx';

const mode = overrides => ({
  isEmergencyActive: false,
  isModeConfirmed: true,
  canChangeMode: true,
  toggleEmergency: jest.fn(),
  loading: false,
  saving: false,
  error: null,
  refresh: jest.fn(),
  ...overrides,
});

test('shows a disabled loading state while the confirmed mode is being saved', () => {
  const emergencyMode = mode({ saving: true });
  render(<EmergencyModeToggle className="emergency-toggle" mode={emergencyMode} />);

  const button = screen.getByRole('button', { name: 'Saving…' });
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute('aria-busy', 'true');
  expect(button).toHaveTextContent('Saving…');
});

test('uses only the confirmed state and refreshes instead of toggling when it is unavailable', () => {
  const emergencyMode = mode({ isEmergencyActive: true, isModeConfirmed: false });
  render(<EmergencyModeToggle className="emergency-toggle" mode={emergencyMode} />);

  fireEvent.click(screen.getByRole('button', { name: 'Refresh emergency mode status' }));

  expect(emergencyMode.refresh).toHaveBeenCalledTimes(1);
  expect(emergencyMode.toggleEmergency).not.toHaveBeenCalled();
  expect(screen.getByRole('button')).toHaveClass('is-active');
});

test('requests the opposite state only after the administrator confirms', () => {
  const emergencyMode = mode();
  const confirm = jest.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  render(<EmergencyModeToggle className="emergency-toggle" mode={emergencyMode} />);

  fireEvent.click(screen.getByRole('button', { name: 'Activate Emergency' }));

  expect(emergencyMode.toggleEmergency).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Activate Emergency' }));
  expect(emergencyMode.toggleEmergency).toHaveBeenCalledWith(true);
  confirm.mockRestore();
});

test('officials without update permission see the mode as a status', () => {
  render(<EmergencyModeToggle className="emergency-toggle" mode={mode({ canChangeMode: false, isEmergencyActive: true })} />);
  expect(screen.getByRole('status')).toHaveTextContent('Emergency Mode');
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
