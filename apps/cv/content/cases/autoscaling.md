@@ problem
slide: 34
headline: 신청이 몰려도 서버를 늘리기 어렵던 구조
lead: 제주이어드림은 상담 신청이 열리면 접속이 몰리는데, S3와 CloudFront 구성으로는 대응이 어려웠습니다.

**기존 구성**

1. **사용자** 상담 신청
2. **CloudFront** 파일 전달
3. **S3** 프론트 파일 보관
4. **Next 서버** 확장이 어려움

**접속 흐름** 개념도

1. 평소
2. 상담 신청 오픈
3. 평소

- **수평 · 수직 확장이 어려움** 몰리는 시간에 맞춰 Next 서버를 늘리거나 키울 수 없음
- **ISR을 쓰지 않아 무거움** 만들어 둔 화면을 재사용하지 못하고 방문할 때마다 새로 불러옴

@@ solution
slide: 35
headline: 인프라를 코드로 두고 요청 수에 맞춰 자동 확장
lead: Next 서버를 EC2에 띄우고, CloudFormation 코드로 요청 수에 따라 늘고 줄게 했습니다.

**CloudFormation 템플릿**

1. **사용자** 상담 신청
2. **로드밸런서** 요청 분산
3. **Auto Scaling 그룹** ② 평소 1대 → 최대 5대 — 점선은 몰릴 때 늘어나는 서버

- **③ 대상당 요청 2,000** Target Tracking 기준
- **① 준비 시간 120초** 이 시간엔 교체하지 않음

```yaml deploy.yml 일부 (CloudFormation)
FrontendASG:
  Type: AWS::AutoScaling::AutoScalingGroup
  Properties:
    HealthCheckType: ELB
    HealthCheckGracePeriod: 120
    MinSize: 1
    MaxSize: 5

ReqScalingPolicy:
  Type: AWS::AutoScaling::ScalingPolicy
  Properties:
    PolicyType: TargetTrackingScaling
    TargetTrackingConfiguration:
      PredefinedMetricSpecification:
        PredefinedMetricType: ALBRequestCountPerTarget
      TargetValue: 2000
```

(코드 표시: ① `HealthCheckGracePeriod: 120`, ② `MinSize: 1` · `MaxSize: 5`, ③ `PredefinedMetricType: ALBRequestCountPerTarget` · `TargetValue: 2000`)

@@ process
slide: 36
headline: 빌드부터 배포까지 Jenkins 한 번에
lead: 배포도 코드를 따라가도록, Jenkins 파이프라인 하나로 빌드부터 스택 배포까지 묶었습니다.

**Jenkins 파이프라인**

1. **amd64 이미지 빌드**
   - Docker로 linux/amd64
   - 실행에 필요한 파일만 추출
   - tar.gz 하나로 압축
2. **S3 업로드**
   - 빌드 번호 · 날짜별 폴더
   - 이전 버전을 덮지 않음
   - 서버가 받아 갈 위치
3. **스택 배포**
   - deploy.yml 한 파일로 정의
   - 버전마다 새 스택 생성
   - 서버 대수와 기준도 포함

**EC2 서버**

4. **서버 실행**
   - S3에서 받아 바로 시작
   - 응답이 올 때까지 확인
   - 요청에 따라 1대에서 5대

- **사라진 단계** ~~AWS 콘솔에 들어가 설정을 손으로 바꾸는 단계~~

@@ result
slide: 37
headline: 피크엔 최대 5대, 평소엔 1대 서버 비용도 함께 절감
lead: 이제 서버 수는 요청 수에 따라 1대에서 5대 사이로 알아서 바뀝니다.

(요청 그래프: 기준선 "기준 대상당 요청 2,000" — 평소엔 기준선 아래, 상담 신청 오픈 때 기준선 위로 솟았다가 신청이 끝나면 다시 내려감. 요청 흐름은 개념도)

| | 평소 | 상담 신청 오픈 | 신청이 끝나면 |
| --- | --- | --- | --- |
| 서버 | **1대** | **최대 5대** | **1대** |
| 동작 | **최소 1대로 유지** 신청이 없는 시간에는 한 대만 실행 | **기준을 넘으면 서버 추가** 새 서버는 120초 준비 후 상태 확인 | **요청이 줄면 자동 축소** 늘어난 서버를 내리고 다시 한 대로 |
