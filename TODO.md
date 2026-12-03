# TODO

- [ ] 검색 노출을 위한 작업
- [ ] 도메인 구매
- [ ] T맵 연동
- [ ] 현재 위치 기능 복구 검토 (위치정보법 신고 여부 확인 후)
  - 삭제 커밋은 `git log --grep="현재 위치 기능 제거"`로 찾는다.
  - 복구 시 `Permissions-Policy: geolocation=()` 헤더(next.config.ts)와 이용약관 위치정보 문구도 함께 바꾼다.
