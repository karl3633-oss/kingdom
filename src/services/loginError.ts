/** Turns a failed Google sign-in into what happened and what to do next. */
export const loginErrorMessage = (err: unknown): string => {
  const code = String((err as { code?: unknown } | null)?.code ?? '');

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return '로그인 창이 닫혔습니다. 다시 시도해 주세요. 창이 저절로 닫혔다면 광고 차단 같은 확장 프로그램을 끄고 시도해 주세요.';
    case 'auth/popup-blocked':
      return '브라우저가 로그인 창을 막았습니다. 주소창의 팝업 차단 표시를 눌러 이 사이트를 허용한 뒤 다시 시도해 주세요.';
    case 'auth/unauthorized-domain':
      return `지금 접속한 주소(${window.location.hostname})는 로그인이 허용되지 않은 주소입니다. 선생님이 알려 주신 주소로 다시 접속해 주세요.`;
    case 'auth/network-request-failed':
      return '구글 로그인 서버에 연결하지 못했습니다. 인터넷 연결을 확인하고, 광고 차단 프로그램을 쓰고 있다면 끈 뒤 다시 시도해 주세요.';
    case 'auth/web-storage-unsupported':
    case 'auth/operation-not-supported-in-this-environment':
      return '이 브라우저에서는 로그인할 수 없습니다. 쿠키를 허용하거나, 크롬 또는 엣지에서 이 주소를 열어 주세요.';
    case 'auth/user-disabled':
      return '사용이 중지된 계정입니다. 다른 구글 계정으로 로그인해 주세요.';
    case 'auth/too-many-requests':
      return '로그인을 너무 여러 번 시도했습니다. 몇 분 뒤에 다시 시도해 주세요.';
    default:
      return `구글 로그인에 실패했습니다. 새로고침한 뒤 다시 시도해 주세요. 계속 안 되면 선생님께 이 오류 코드를 알려 주세요: ${code || '알 수 없음'}`;
  }
};
