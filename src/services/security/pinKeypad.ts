/** 키패드에 배치할 숫자 0~9다. */
const KEYPAD_DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** 0 이상 max 미만의 정수를 암호학적 난수로 뽑는다. */
function randomIndex(max: number): number {
  // Math.random은 예측 가능성이 있어 브라우저와 서버 모두 지원하는 Web Crypto를 사용한다.
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] % max;
}

/** 숫자 0~9를 무작위 순서로 섞어 반환한다. */
export function createShuffledDigits(): string[] {
  // 카드 비밀번호 키패드처럼 숫자 위치를 매번 바꿔
  // 옆에서 손가락 위치만 보고 비밀번호를 알아내기 어렵게 한다. (Fisher-Yates 셔플)
  const digits = [...KEYPAD_DIGITS];

  for (let index = digits.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1);
    [digits[index], digits[swapIndex]] = [digits[swapIndex], digits[index]];
  }

  return digits;
}
