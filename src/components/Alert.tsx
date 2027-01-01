import { useError, useFilter } from '../hooks';
import { alertCss, errorCss } from '../styles';

export default function Alert() {
  const { error } = useError();
  const { alert } = useFilter();
  return error ? (
    <div css={errorCss}>{error}</div>
  ) : alert ? (
    <div css={alertCss}>{alert}</div>
  ) : null;
}
