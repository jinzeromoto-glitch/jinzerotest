# 허진영 · Digital Artist Studio 2.0

GitHub Pages에서 저장소 루트를 그대로 제공하는 정적 사이트입니다. 작가 승인 전에는 main에 병합하거나 배포하지 마세요. 확인용 브랜치는 feature/digital-artist-studio-v2입니다.

## 작품 추가와 수정

1. 원본 JPEG 또는 PNG를 originals 폴더에 복사합니다. 원본 파일과 색상 프로필을 보존하세요.
2. studio.json의 works에서 항목 하나를 복제합니다. 새 id는 HJ-13처럼 사용하지 않은 번호로 정하고 src에는 originals/HJ-13.jpg처럼 실제 경로를 씁니다. 기존 id는 URL과 QR에 쓰이므로 변경하지 마세요. 복제한 sha256은 제거합니다. 최초 12점의 sha256은 원본 보호용이므로 유지합니다.
3. en에 확인된 영문 제목을 쓰고 ko와 ja는 확인된 경우에만 입력합니다. 미등록 언어에서는 en을 표시합니다. cap은 원문 표기를 유지하며 재료, 크기, 연도를 공백과 가운데점으로 구분합니다. 기존 예시는 `유화 · 30호 · 2026`입니다. 모르는 항목은 생략합니다. 크기는 `116.7 × 91.0 cm` 형식으로 입력합니다. 새 재료의 번역은 studio.js의 materials에 추가합니다. n, col, series는 기존 기록 보존용입니다.
4. 첫 화면에 넣을 작품은 selected에 관리번호를 순서대로 넣습니다. portfolios에는 전시별로 title과 ids 배열을 추가합니다. 현재 현대산수연구는 기존 시리즈를 묶은 온라인 포트폴리오입니다. statement는 한국어 작가노트 단락이고, statementTitle은 언어별 제목, statementTranslations는 영어(en)와 일본어(ja) 번역 단락입니다. 세 언어의 내용을 함께 갱신하세요. email에는 공개가 승인된 주소만 넣습니다.
5. 아래 명령으로 다시 생성합니다. 기존 작품 정보 수정도 같은 절차를 따릅니다. 생성된 HTML은 직접 편집하지 마세요.

```sh
python -m pip install -r requirements.txt
python build.py
python -m http.server 8000
```

http://localhost:8000/ 에서 확인하고 studio.json, 원본, 관리번호 폴더 전체와 index.html을 함께 커밋합니다. 작품별 폴더에는 정적 페이지, 무손실 WebP 미리보기, QR이 있습니다. 공유 주소는 build.py의 base에 지정한 GitHub Pages 기본 경로입니다. 도메인을 바꾸면 base를 변경하고 다시 생성하세요. 인쇄용 QR은 배포 후 연결을 확인하세요.

## 전시·수상 기록

`studio.json`의 `cv.exhibitions`와 `cv.awards`에 기록을 추가합니다. 각 표기 필드는 `ko`, `en`, `ja`를 함께 관리합니다. 단체전의 `venue`, `location`, 선택 필드 `title`, `details` 및 수상의 `competition`, `award`, `category`, `workId`를 기입합니다. 정확한 개최·수상일이 확인된 경우에만 `date`를 추가합니다. `workId`는 실제 작품 관리번호를 사용합니다. 예정 전시나 미확인 수상은 완료 이력에 등록하지 않습니다.

## 관람 및 검증

- 작품 제목으로 상세 페이지를 열고 PDF / 인쇄에서 PDF로 저장합니다. 작품 이미지를 누르면 원본 확대와 방향키 이동을 사용할 수 있습니다.
- 크기 비교는 cm 기록이 있는 작품의 긴 변을 기준으로 사진을 비례 표시합니다. 호수만 있는 작품은 제외합니다. 사진 여백에 따라 차이가 있을 수 있습니다.
- GitHub Actions는 푸시와 PR에서 JS 문법, 원본 해시, 관리번호와 포트폴리오 참조, 정적 페이지 생성을 검사합니다. 배포 작업은 없습니다.
- Linux에서 /usr/bin/chromium과 Python playwright가 설치되어 있으면 `python test.py`로 모바일과 PC 관람 기능을 검사합니다.
