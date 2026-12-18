# TODO

- [ ] 검색 노출을 위한 작업
- [ ] 도메인 구매
- [ ] T맵 연동
- [ ] 사업자·위치기반서비스 신고 후 사이트 비밀번호 잠금 해제
  - `src/proxy.ts`의 잠금 확인과 `/unlock`, `/api/unlock`, `PinGate`를 제거한다.
- [ ] 현재 위치 기능 복구 검토 (위치정보법 신고 여부 확인 후)
  - 삭제 커밋은 `git log --grep="현재 위치 기능 제거"`로 찾는다.
  - 복구 시 `Permissions-Policy: geolocation=()` 헤더(next.config.ts)와 이용약관 위치정보 문구도 함께 바꾼다.
