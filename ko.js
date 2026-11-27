export const korean = Object.fromEntries(`
Stock label|재고 꼬리표
Unallocated stock|미배정 재고
Reservations appear as separate tagged stock rows. Select these rows when creating a DO.|재고를 예약하면 꼬리표가 붙은 별도 행이 생성됩니다. DO 생성 시 출고할 재고 행을 선택하세요.
No reserved stock for this customer.|해당 고객용으로 예약된 재고가 없습니다.
Choose reserved stock rows and enter the quantity to ship from each.|출고할 예약 재고 행을 골라 각각 수량을 입력하세요.
Select valid reserved stock rows.|유효한 예약 재고 행을 선택하세요.
Selected quantity exceeds the remaining reserved stock.|선택한 수량이 해당 예약 재고의 남은 수량을 초과합니다.
Selected stock must match the delivery quantities.|선택한 재고 수량과 출고 수량이 일치해야 합니다.

Edit order|주문서 수정
Delete order|주문서 삭제
Reject order|주문서 반려
Cancel order|주문서 취소
Edit and resubmit|수정 후 재제출
Edit sales order|영업 주문서 수정
Save and resubmit|저장 후 재제출
Rejected|반려
Cancelled|취소
Decision reason|처리 사유
Order rejected|주문 반려
Order cancelled|주문 취소
Order deleted|주문서가 삭제되었습니다
Sales updated and resubmitted the order|영업이 주문서를 수정하고 재제출했습니다
This permanently deletes the order from this demo.|이 데모에서 주문서가 영구 삭제됩니다.
Enter a reason.|사유를 입력하세요.
This order cannot be edited or deleted after fulfilment has started.|출고 처리가 시작된 주문서는 수정하거나 삭제할 수 없습니다.
Only pending orders without fulfilment can be rejected.|출고 처리가 시작되지 않은 승인 대기 주문만 반려할 수 있습니다.
Orders with shipments, invoices, or ERP records cannot be cancelled.|출고되었거나 인보이스 또는 ERP 기록이 있는 주문은 취소할 수 없습니다.
Editing and deletion are available before fulfilment starts, except for cancelled orders.|취소된 주문을 제외하고 출고지시서 생성 전에 수정·삭제할 수 있습니다.
Order not found.|주문서를 찾을 수 없습니다.
Order → Shipment → Invoice|주문 → 발송 → 인보이스
Order / Delivery order|주문 / 출고지시서
Invoice|인보이스
Issued|발행 완료
Issued date|발행일
Automatically issued|자동 발행 완료
Awaiting delivery completion|배송 완료 대기
Invoices can be issued after delivery is complete.|배송 완료 후 인보이스를 발행할 수 있습니다.
Operations reviews completed deliveries and issues invoices manually.|운영자가 배송 완료 건을 확인하고 인보이스를 직접 발행합니다.
Awaiting Operations issuance|운영자 발행 대기
Issue invoice|인보이스 발행
issued by Operations|운영자가 발행함
Operator|운영 담당자
Desk lamp|탁상용 조명
Customer allocation|고객용 가용 재고
Allocated quantity|배정 수량
Used in DOs|DO 사용 수량
Remaining allocation|남은 예약 수량
Release unused allocation|남은 예약 해제
Legacy reservation|기존 예약 · 고객 미지정
Reserve stock by warehouse and customer. DOs consume the selected customer’s allocated stock.|창고와 고객별로 재고를 예약합니다. DO 생성 시 선택한 고객에게 배정된 재고를 사용합니다.
Reserve stock for this customer in the selected warehouse before creating a DO.|선택한 창고에서 해당 고객용 재고를 먼저 예약하세요.
Use your assigned warehouse.|선택한 창고를 사용하세요.
Select an active customer for this reservation.|예약할 활성 고객을 선택하세요.
Only the assigned operator can release this reservation.|해당 창고를 선택한 후 재고 예약을 해제하세요.
No unused reservation remains to release.|해제할 수 있는 남은 예약 수량이 없습니다.
Reserve inventory for your customer in Inventory before creating a DO.|DO 생성 전 재고 관리에서 담당 고객용 재고를 예약하세요.
Release the legacy full-order reservation before using assigned stock.|담당자별 재고를 사용하려면 기존 주문 전체 예약을 먼저 해제하세요.
Insufficient stock assigned to you for this customer. Reserve stock in Inventory first.|선택한 창고에 해당 고객용으로 배정된 재고가 부족합니다. 먼저 재고 관리에서 예약하세요.
WORKSPACE|워크스페이스
Demo environment|데모 환경
Fictional data · AI Innovation Awards|가상 데이터 · AI 혁신 어워드
View as|역할 전환
Sales|영업
Operations|운영
Finance|재무
Customer|고객
SALES PORTAL|영업 포털
OPERATIONS PORTAL|운영 포털
FINANCE PORTAL|재무 포털
CUSTOMER PORTAL|고객 포털
Overview|대시보드
Orders|주문
Notifications|알림
Order history|주문 이력
Inventory|재고
Pickup schedule|픽업 일정
Automations|자동화
Sales overview|영업 대시보드
Assigned orders|담당 주문
Customers|고객 관리
Finance overview|재무 대시보드
Receivables|미수금
Overdue invoices|연체 인보이스
Unallocated receipts|미배정 입금
Cash movements|입출금 내역
Billing customers|고객 청구 정보
My orders|내 주문
All orders|모든 주문
Pending approval|승인 대기
Approved|승인 완료
Needs review|검토 필요
Reviewed|검토 완료
Awaiting Sales|영업 답변 대기
Stock shortage|재고 부족
Pickup needed|픽업 배정 필요
Pickup today|오늘 픽업
POD needed|배송 증빙 필요
Invoice needed|인보이스 발행 필요
Not shipped|출고 전
In transit|배송 중
Out for delivery|배달 중
Delivered|배송 완료
Partially delivered|부분 배송 완료
Delayed shipment|배송 지연 건
Delayed|지연
Pickup scheduled|픽업 예정
Scheduled|예약됨
Unscheduled|미배정
Awaiting pickup|픽업 대기
Invoice pending|인보이스 발행 대기
Unpaid|미입금
Paid|수금 완료
Partially paid|부분 입금
Issued invoices paid · billing incomplete|발행분 수금 완료 · 미발행분 있음
Filter|필터
Order|주문
Amount|금액
Approval|승인 상태
Shipment|배송
Pickup date|픽업일
Payment|수금
Review|검토
No orders match this view.|조건에 맞는 주문이 없습니다.
Time|일시
Source|유형
Event|이벤트
No notifications.|알림이 없습니다.
Open notifications|알림 보기
Open order|주문 열기
Mark read|읽음 처리
Simulated email|모의 이메일
Read|읽음
New|새 알림
Review business events and open the originating order.|업무 알림을 확인하고 해당 주문을 여세요.
Manage assigned accounts, contacts, and default delivery addresses.|담당 고객과 연락처, 기본 배송지를 관리합니다.
Register customer|고객 등록
Manage customer accounts and follow orders through warehouse dispatch and delivery.|고객을 관리하고 주문의 출고 및 배송 상태를 확인합니다.
Create order|주문 생성
Assigned customers|담당 고객
Recent orders|최근 주문
Create orders and follow your submissions. Signed in as 영업 담당자 1, demo sales representative.|주문을 생성하고 제출한 주문의 진행 상황을 확인합니다. 데모 영업 담당자 영업 담당자 1으로 보는 중입니다.
Read-only order and delivery updates for your selected demo account.|선택한 데모 고객의 주문과 배송 현황을 읽기 전용으로 확인합니다.
Demo customer|데모 고객
Read only|읽기 전용
Order summary|주문 현황
Order operations|주문 운영
Review orders, check warehouse stock, and coordinate pickups.|주문을 검토하고 창고 재고와 픽업 일정을 확인합니다.
Open order queue|주문 대기열 열기
Order queue|주문 대기열
Open an order to review anomalies, approve it, and manage fulfilment.|주문 상세에서 이상 내역을 검토하고 승인 및 출고를 처리합니다.
All sales orders|전체 영업 주문
A timestamped record of approvals, fulfilment, payments, and connector activity.|승인, 출고, 수금 및 연동 기록을 시간순으로 확인합니다.
Automation activity|자동화 이력
Demo events from simulated email, Carrier tracking, and ERP handoff.|이메일, Carrier 배송 추적 및 ERP 전송의 모의 기록입니다.
Email and Carrier|이메일 및 Carrier
Order events queue fictional emails. Advance tracking and collect a demo proof of delivery from an order.|주문 이벤트의 모의 이메일을 기록합니다. 주문 상세에서 배송 상태를 갱신하고 데모 배송 증빙을 수집할 수 있습니다.
ERP handoff|ERP 전송
Send an approved order from its detail view to generate a simulated ERP reference and inspect the payload.|승인된 주문을 상세 화면에서 전송하면 모의 ERP 참조번호와 전송 데이터를 확인할 수 있습니다.
Email simulation|이메일 시뮬레이션
Carrier simulation|Carrier 시뮬레이션
ERP simulation|ERP 시뮬레이션
Operations requested clarification.|운영팀이 확인을 요청했습니다.
Review the outstanding request with Sales.|영업팀과 미해결 요청을 확인하세요.
Confirm a lower quantity or plan replenishment before reserving inventory.|재고 예약 전에 수량을 조정하거나 재입고 일정을 확인하세요.
Check carrier availability and review the document gap.|운송사의 문서 제공 여부를 확인하세요.
The shipment has a recorded delay.|배송 지연이 기록됐습니다.
Check the carrier update and inform Sales.|운송사 상태를 확인하고 영업팀에 알리세요.
Ask Finance to review and allocate the receipt.|재무팀에 입금 검토와 배정을 요청하세요.
Request Sales confirmation|영업에 확인 요청
Create DO|납품서(DO) 생성
Approve and create DO|주문 승인 및 DO 생성
Reply and resubmit|답변 및 재제출
Close|닫기
Order information|주문 정보
Requested delivery|희망 배송일
Product|상품
Quantity|수량
Unit price|단가
Order total|주문 합계
Operations request|운영팀 요청
Rule-based anomaly detection|규칙 기반 이상 탐지
Human review|담당자 검토
Review note|검토 메모
Why is this order acceptable?|이 주문을 진행해도 되는 이유를 입력하세요.
Clear anomaly|이상 검토 완료
Activity and notifications|활동 이력 및 알림
Inventory and ERP tools|재고 및 ERP 도구
Reserve full order|전체 주문 재고 예약
Release full-order reservation|전체 주문 재고 예약 해제
Send to simulated ERP|모의 ERP로 전송
Issue invoice|인보이스 발행
Tracking pending|운송장 대기
Delivery delayed|배송 지연
Change pickup|픽업 일정 변경
Schedule pickup|픽업 일정 지정
Confirm dispatch|출고 확정
Check simulated Carrier|모의 Carrier 상태 확인
Clear delay|배송 지연 해제
Record delay|배송 지연 기록
Retry simulated POD|모의 배송 증빙 재수집
POD unavailable|배송 증빙을 받을 수 없음
Legacy invoice|기존 인보이스
Billing snapshot|발행 당시 청구 정보
Record receipt for invoice|인보이스 입금 등록
Receipt|입금
Refund|환불
Delivery orders (DOs)|납품서(DO)
No delivery orders yet.|작성된 납품서가 없습니다.
Shipments and tracking|배송 및 운송장
Simulated Carrier connector. Checks advance the demo carrier and attempt POD collection on delivery.|Carrier 시뮬레이션입니다. 상태를 확인하면 데모 배송이 진행되고, 배송 완료 시 배송 증빙(POD) 수집을 시도합니다.
No shipment yet.|배송 건이 없습니다.
Invoices|인보이스
No invoices issued.|발행된 인보이스가 없습니다.
Payments|수금 내역
Documents and PODs|문서 및 배송 증빙
No proof of delivery available.|조회할 배송 증빙이 없습니다.
Back to order|주문으로 돌아가기
Reason for delay|지연 사유
Pickup window|픽업 시간대
Carrier|운송사
Save update|변경사항 저장
Order updated|주문이 업데이트됐습니다.
Pick|피킹
Pick all available|가용 수량 모두 선택
Create delivery order (DO)|납품서(DO) 작성
Demo Paris warehouse|파리 데모 창고
Order item|주문 품목
Remaining|남은 수량
On hand|실재고
Reserved|예약 수량
Available|가용 재고
Pick quantity|피킹 수량
This order can use its existing reservation.|이 주문의 기존 예약 재고를 사용할 수 있습니다.
Unit price (€)|단가 (€)
Remove line|품목 삭제
Register or activate a customer first|고객을 먼저 등록하거나 활성화하세요.
Create sales order|판매 주문 생성
Delivery addresses are checked using demo rules for France.|프랑스 주소에 대해 데모 검증 규칙을 적용합니다.
Street address|도로명 주소
Postal code|우편번호
City|도시
Requested delivery date|희망 배송일
Order lines|주문 품목
Add product|상품 추가
Submit order|주문 제출
Message to Sales|영업팀에 보낼 메시지
What should Sales confirm?|영업팀이 확인해야 할 내용을 입력하세요.
Response to Operations|운영팀에 보낼 답변
Send confirmation request|확인 요청 보내기
Order requires correction|주문 수정 필요
Sales resubmitted the order|영업팀이 주문을 재제출했습니다.
Wait for the Sales response before approving.|승인 전에 영업팀의 답변을 기다리세요.
Use the order document sections to manage fulfilment.|주문 상세의 문서 섹션에서 출고를 관리하세요.
Select an active assigned customer.|활성 상태인 담당 고객을 선택하세요.
New order submitted|새 주문이 제출됐습니다.
No records in this view.|표시할 내역이 없습니다.
Search customers|고객 검색
Status|상태
All|전체
Active|활성
Inactive|비활성
Company|회사
Contact|담당자
Billing legal name|청구 법인명
Accounts email|회계 이메일
VAT number|VAT 번호
Payment terms (days)|결제 기한(일)
Company name|회사명
Contact name|담당자 이름
Contact email|담당자 이메일
Save billing details|청구 정보 저장
Save customer|고객 정보 저장
Create order for customer|이 고객의 주문 생성
Warehouse inventory|창고 재고
Demo Paris warehouse · available stock reflects reservations and confirmed shipments.|파리 데모 창고 · 예약 및 확정 출고를 가용 재고에 반영합니다.
Supporting warehouse pickup slots and carrier assignments. Open an order to make changes.|창고 픽업 시간과 운송사 배정을 확인합니다. 변경하려면 해당 주문을 여세요.
Review invoices, allocate receipts, and record demo refunds.|인보이스를 확인하고 입금을 배정하거나 데모 환불을 기록합니다.
Record receipt|입금 등록
Manage billing identities and payment terms.|고객의 청구 정보와 결제 기한을 관리합니다.
Reference|참조번호
Date|일자
Type|유형
Unallocated|미배정
Invoice|인보이스
Due|만기일
Due date|만기일
France|프랑스
Outstanding|미수 잔액
Overdue|연체
Receipt reference|입금 참조번호
Receipt date|입금일
Amount (€)|금액 (€)
Save receipt|입금 저장
Originating order|관련 주문
Allocate to invoice|인보이스에 배정
Allocate receipt|입금 배정
Refund unallocated funds|미배정 금액 환불
Refund reference|환불 참조번호
Refund date|환불일
Record refund|환불 등록
Allocation|입금 배정
Enter valid billing details and payment terms.|유효한 청구 정보와 결제 기한을 입력하세요.
Enter the company name, contact, and email.|회사명, 담당자 이름 및 이메일을 입력하세요.
A customer with this name already exists.|같은 이름의 고객이 이미 있습니다.
Customer saved|고객 정보를 저장했습니다.
Enter a valid receipt reference, date, customer, and amount.|유효한 입금 참조번호, 입금일, 고객 및 금액을 입력하세요.
This receipt reference already exists.|같은 입금 참조번호가 이미 있습니다.
Receipt recorded|입금을 등록했습니다.
Select a valid receipt and invoice.|유효한 입금 기록과 인보이스를 선택하세요.
Select the originating customer order for the refund.|환불과 연결할 고객 주문을 선택하세요.
Receipt allocated|입금을 배정했습니다.
Refund recorded|환불을 등록했습니다.
Vacuum cleaner|진공청소기
Installation accessory kit|설치 부자재 키트
Mini fan|소형 선풍기
Electric kettle|전기포트
Demo Receiving Desk|데모 입고 담당
Demo Purchasing Desk|데모 구매 담당
Enter a street address with a building number and street name.|건물 번호와 도로명을 입력하세요.
Enter a five-digit French postal code.|프랑스 우편번호 5자리를 입력하세요.
Enter a delivery city.|배송지 도시를 입력하세요.
The postal code does not match the selected delivery city.|배송지 도시와 우편번호가 일치하지 않습니다.
Select a demo customer.|데모 고객을 선택하세요.
Each line needs a product, a positive whole quantity, and a positive price with up to two decimals.|각 품목에 상품, 양의 정수 수량, 소수점 두 자리 이하의 양수 단가를 입력하세요.
Order submitted by Sales|영업팀이 주문을 제출했습니다.
Order receipt queued for|주문 접수 알림 대기
Shipment update queued|배송 상태 알림 대기
Proof of delivery collected|배송 증빙을 수집했습니다.
Approved order accepted|승인 주문 전송 완료
Enter a reason for clearing the anomaly.|이상 검토를 완료하는 이유를 입력하세요.
Anomaly cleared|이상 검토 완료
Order approved by Operations|운영팀이 주문을 승인했습니다.
Approval notification queued|승인 알림 대기
Delivery order issued|납품서 발행
Invoice issued|인보이스 발행
Invoice notification queued|인보이스 알림 대기
Payment recorded|입금이 기록됐습니다.
Payment confirmation queued|입금 확인 알림 대기
This action is unavailable for the current order state.|현재 주문 상태에서는 이 작업을 할 수 없습니다.
Ask Sales to confirm quantities and pricing, then record a human review.|영업팀에 수량과 단가 확인을 요청하고 검토 결과를 기록하세요.
The order is waiting for approval.|주문이 승인을 기다리고 있습니다.
Ask Operations to finish the approval review.|운영팀에 검토를 완료하도록 요청하세요.
The approved order has no ERP reference.|승인된 주문에 ERP 참조번호가 없습니다.
Send the structured order payload to the simulated ERP connector.|구조화된 주문 데이터를 모의 ERP로 전송하세요.
Carrier shows delivered and no proof is recorded.|Carrier 상태가 배송 완료이지만 증빙 기록이 없습니다.
Collect the simulated proof of delivery.|모의 배송 증빙을 수집하세요.
Enter a message before creating any delivery orders or sending to ERP.|납품서를 작성하거나 ERP에 전송하기 전에 확인 메시지를 입력하세요.
Operations requested clarification|운영팀이 확인을 요청했습니다.
Enter a response for Operations.|운영팀에 보낼 답변을 입력하세요.
Enter a positive whole quantity for each line.|각 품목의 수량을 양의 정수로 입력하세요.
Sales resubmitted order|영업팀이 주문을 재제출했습니다.
Only active shipments can be delayed.|진행 중인 배송에만 지연을 기록할 수 있습니다.
Enter a reason for the delay.|배송 지연 사유를 입력하세요.
Delivery delay cleared|배송 지연이 해제됐습니다.
Delivery delay notification queued|배송 지연 알림 대기
Delivery delay cleared notification queued|배송 지연 해제 알림 대기
An approved unshipped order is required.|승인됐고 출고 전인 주문만 선택할 수 있습니다.
Inventory reserved|재고 예약 완료
Only unshipped reservations can be released.|출고 전 예약만 해제할 수 있습니다.
Inventory released and pickup cleared|재고 예약과 픽업 일정이 해제됐습니다.
This warehouse pickup slot is already booked.|이미 예약된 창고 픽업 시간입니다.
Select a pickup date from today onward, a time slot, and a carrier. A delivery order and reserved stock are required.|오늘 이후의 픽업 날짜와 시간대, 운송사를 선택하세요. 납품서와 재고 예약이 필요합니다.
Enter a positive amount within the unallocated receipt balance.|미배정 입금 잔액 이내의 양수를 입력하세요.
Select an invoice for this customer and an amount within its outstanding balance.|이 고객의 인보이스를 선택하고 미수 잔액 이내의 금액을 입력하세요.
Finance allocated receipt|재무팀이 입금을 배정했습니다.
Enter a refund reference and a valid date.|환불 참조번호와 유효한 날짜를 입력하세요.
Simulated email queued|모의 이메일 대기
Order awaiting review|주문 검토 대기
Resolve any Sales requests or open anomaly reviews before creating a DO.|납품서를 생성하기 전에 영업팀의 답변 또는 이상 검토를 완료하세요.
Confirm that you have reviewed the order.|주문을 검토했는지 확인하세요.
Pick at least one item within the remaining order quantities.|남은 주문 수량 이내에서 하나 이상의 품목을 선택하세요.
An approved delivery order without an invoice is required.|인보이스가 아직 없는 승인된 납품서가 필요합니다.
Reserve stock and select a valid pickup date, slot, and carrier.|재고를 예약하고 유효한 픽업 날짜, 시간 및 운송사를 선택하세요.
Reserve stock and schedule a pickup before dispatch.|출고 전에 재고를 예약하고 픽업 일정을 지정하세요.
Dispatch the shipment and associate a tracking number first.|먼저 출고를 확정하고 운송장 번호를 연결하세요.
Proof of delivery is available only after delivery.|배송 완료 후 배송 증빙을 확인할 수 있습니다.
AI Playground|AI 플레이그라운드
Rule-based suggestions and simulated data. Review the evidence before acting.|규칙 기반 제안과 모의 데이터를 제공합니다. 작업 전에 근거를 확인하세요.
Review before submitting|제출 전 주문 검토
Review sample order|예시 주문 검토
Review order|주문 검토
Order review result|주문 검토 결과
Previous approved order|이전 승인 주문
Previous product codes|이전 상품 코드
Current product codes|이번 상품 코드
Confirm product code changes|변경된 상품 코드를 확인하세요
No new product codes compared with the previous order.|이전 주문과 비교해 새 상품 코드가 없습니다.
No approved order history for this customer.|이 고객의 승인 주문 이력이 없습니다.
Upcoming replacement · demo installation record|교체 예정 · 데모 설치 이력
No replacement schedule on file.|등록된 교체 일정이 없습니다.
Headquarters replenishment|본사 발주 검토
Planning data|계산에 사용할 데이터
Current portal data|현재 포털 데이터
Sample shortage|재고 부족 예시
Compares open DOs and approved quantities without a DO against on-hand stock and dated inbound supply.|미출고 DO 및 DO 미발행 승인 수량을 실재고와 입고 예정 수량에 대조합니다.
Calculate replenishment|발주 필요 수량 계산
Replenishment result|발주 검토 결과
Open demand|미출고 수요
Confirmed inbound|확정 입고 예정
Suggested quantity|권장 발주 수량
Demand references|수요 근거
Needed by|필요일
Date unknown|일정 미정
No open demand for this product.|이 상품의 미출고 수요가 없습니다.
Sample data · 20 units are due in before the demand date.|예시 데이터 · 필요일 전에 20개가 입고될 예정입니다.
Current portal data · inbound orders are unavailable and counted as zero.|현재 포털 데이터 · 입고 예정 주문 데이터가 없어 0으로 계산합니다.
Headquarters order draft|본사 발주 초안
Requested receipt date|희망 입고일
Headquarters replenishment request|본사 재고 보충 요청
To confirm|확인 필요
Draft only · no order is sent.|검토용 초안입니다.
No replenishment required for the recorded demand.|기록된 수요 기준으로 추가 발주가 필요하지 않습니다.
Customer credit check|고객 신용조회
Simulated credit API · fictional business identifiers and limits.|모의 신용조회 API · 가상의 법인 식별번호와 신용한도
Run simulated credit check|모의 신용조회 실행
No simulated credit file for this customer.|이 고객의 모의 신용조회 자료가 없습니다.
Business identifier|법인 식별번호
Credit grade|신용등급
Credit limit|신용한도
Checked on|조회일
Outstanding invoices|인보이스 미수금
Pending order value|승인 대기 주문 금액
Remaining after pending orders|대기 주문 반영 후 잔여 한도
Receipt and advance matching|입금 및 선입금 매칭
Sample prepayment|선입금 예시
Matches the customer and reference against invoices and approved orders.|고객과 입금 참조번호를 인보이스 및 승인 주문과 대조합니다.
Review receipt|입금 검토
Unallocated amount|미배정 금액
Invoice candidate|인보이스 배정 후보
Advance payment candidate|선입금 후보
Customer and order reference match. No invoice has been issued.|고객과 주문 참조번호가 일치하며 인보이스는 발행 전입니다.
Suggested advance|권장 선입금 금액
No confident match. Confirm with Finance before allocating.|일치하는 후보를 찾지 못했습니다. 배정 전에 재무팀과 확인하세요.
Suggestion only · no funds are allocated.|검토용 제안입니다.
European warehouse inventory|유럽 창고 재고
Available stock reflects warehouse reservations and confirmed shipments.|가용 재고에는 창고별 예약과 출고 확정 수량이 반영됩니다.
Paris|파리
Germany|독일
Frankfurt|프랑크푸르트
Warehouse|창고
Actions|작업
Reserve stock|재고 예약하기
Stock reservation notes|재고 예약 내역
Reserved by|예약 담당자
Reservation note|예약 메모
Operator mention|담당자 멘션
Confirm reservation|예약 확정
Release reservation|예약 해제
Reservation released|재고 예약을 해제했습니다.
Stock reserved|재고를 예약했습니다.
Enter a quantity within this warehouse’s available stock.|이 창고의 가용 재고 이내로 수량을 입력하세요.
Enter an operator mention and a reservation note.|담당자 멘션과 예약 메모를 입력하세요.
Select a valid warehouse.|창고를 선택하세요.
Sample air shipment|항공 발주 예시
Sample sea shipment|해상 발주 예시
Manual reservations|수동 예약
First shortage date|첫 부족 예상일
Sea order deadline|해상 발주 마감일
Air order deadline|항공 발주 마감일
Suggested transport|추천 운송 방식
Sea|해상
Air|항공
Transport|운송 방식
Confirm need date|필요일 확인 필요
Escalate shortage|납기 대응 필요
Replenishment alerts (sea 4 months · air 1 month)|재고 부족 예보 (해상 4개월 · 항공 1개월)
No shortages projected from approved orders.|승인 주문 기준으로 예상되는 재고 부족이 없습니다.
Open replenishment planner|본사 발주 검토 열기
Annual installation and maintenance service|연간 설치·유지보수 서비스
Finance notices and contract follow-up|재무 통지와 계약 후속 처리
Notice sending alerts|통지서 발송 대상 알림
Annual maintenance notices appear 30 days before the order anniversary. Payment notices appear after the invoice due date.|유지보수 통지는 주문일 기준 매년 30일 전부터 표시합니다. 결제 통지는 인보이스 만기일 이후 표시합니다.
Annual maintenance notice|유지보수 연간 통지
Overdue payment notice|미수금 통지
Notice type|통지 유형
Relevant date|기준일
Record demo notice as sent|데모 통지 발송 기록
No notices to send.|발송 대상 통지가 없습니다.
Overdue contract termination tracker|미수 계약해지 트래커
Review cases after recording the payment notice. Status changes are demo records.|미수금 통지 기록 후 해지 검토를 진행합니다. 상태 변경은 데모 기록입니다.
Notice sent date|통지 발송일
Termination recorded|계약해지 기록 완료
Termination in review|해지 검토 중
Awaiting payment|입금 대기
Record termination|계약해지 기록
Start termination review|해지 검토 시작
No cases with an overdue notice recorded.|미수금 통지를 기록한 건이 없습니다.
Demo status saved|데모 처리 상태를 저장했습니다.
Demo example|데모 예시
`.trim().split('\n').map(row=>row.split('|')));
