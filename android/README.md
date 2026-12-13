# MOKKU Android 평가용 APK

기존 웹 서비스 https://mokku-party.vercel.app/ 를 WebView로 실행하는 온라인 설치형 버전이다. 운영 웹 및 Backend는 변경하지 않는다. 인터넷 연결이 필요하며, 독립 시연은 기존 #B HTML을 사용한다. 로그인 계정은 필요 없으며 파티별 코드로 접근한다. 외부 공유/쇼핑은 설치 앱 또는 브라우저로 연결한다. 브라우저와 WebView의 저장소는 별개이므로 이전 파티 목록이 자동 공유되지는 않는다.

- 패키지: kr.mokku.app / 버전 1.0-evaluation / Android 8.0(API 26) 이상
- JDK 17, Gradle 8.9, AGP 8.7.3, compileSdk 35, Build Tools 35.0.0, targetSdk 34
- Actions의 Build MOKKU APK 실행 후 Artifacts에서 MOKKU-Android-APK 다운로드 및 압축 해제
- 평가용 debug 서명 APK이며 Google Play 배포용 릴리스 서명은 아니다. 빌드마다 서명 키가 달라질 수 있으므로 업데이트 설치 실패 시 기존 평가 앱 삭제 후 재설치(로컬 데이터 삭제 주의).
- 실제 스마트폰 설치/실행, 카카오 공유 등은 별도 시험 필요. 운영 서버에 테스트 데이터를 저장할 수 있으므로 가상 입력을 사용하고 테스트 파티를 정리한다.
- 비밀키, 운영 DB 설정, 서명 키를 저장소에 포함하지 않는다.
