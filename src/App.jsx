import { useMemo, useState } from "react";
import "./style.css";
import {
  calculateWeeklyEscrow,
  calculateWeeklyFunds,
  calculateWeeklyGrant,
  calculateWeeklyMortgagePayment,
  formatCurrency,
} from "./utils/calculator";

const menuLinks = [
  { id: "요약", target: "overview" },
  { id: "투자 항목", target: "investments" },
  { id: "운영비", target: "operating" },
  { id: "모기지", target: "mortgages" },
  { id: "주택 승인", target: "request" },
  { id: "보고서", target: "report" },
];

const initialInvestments = [
  {
    itemNumber: "I-001",
    itemName: "국채형 펀드",
    estimatedAnnualReturn: 18000000,
    lastUpdated: "2026-05-01",
  },
  {
    itemNumber: "I-002",
    itemName: "인덱스 펀드",
    estimatedAnnualReturn: 9200000,
    lastUpdated: "2026-05-02",
  },
];

const initialOperatingExpense = {
  estimatedAnnualOperatingExpense: 1500000,
  lastUpdated: "2026-05-03",
};

const initialMortgages = [
  {
    accountNumber: "M-001",
    mortgageeLastName: "김",
    originalHomePrice: 380000,
    mortgageIssuedDate: "2024-07-01",
    weeklyPIAmount: 700,
    combinedGrossWeeklyIncome: 2200,
    incomeUpdatedDate: "2026-05-12",
    annualRealEstateTax: 5200,
    taxUpdatedDate: "2026-04-21",
    annualInsurancePremium: 1300,
    insuranceUpdatedDate: "2026-04-21",
  },
  {
    accountNumber: "M-002",
    mortgageeLastName: "이",
    originalHomePrice: 345000,
    mortgageIssuedDate: "2025-03-14",
    weeklyPIAmount: 620,
    combinedGrossWeeklyIncome: 1800,
    incomeUpdatedDate: "2026-05-13",
    annualRealEstateTax: 4300,
    taxUpdatedDate: "2026-04-17",
    annualInsurancePremium: 1200,
    insuranceUpdatedDate: "2026-04-17",
  },
];

const initialRequestForm = {
  applicantName: "",
  homePrice: "",
  marriedYears: "2",
  bothEmployed: true,
  areaMedianPrice: "550000",
  savings: "42000",
  combinedWeeklyIncome: "2300",
  annualRealEstateTax: "5200",
  annualInsurancePremium: "1300",
};

function getStandardWeeklyPayment(form) {
  const homePrice = Number(form.homePrice || 0);
  const principal = homePrice * 0.9;
  if (principal <= 0) {
    return 0;
  }

  const annualInterestRate = 0.075;
  const monthlyRate = annualInterestRate / 12;
  const months = 30 * 12;
  const monthlyPI =
    (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
  const weeklyPI = (monthlyPI * 12) / 52;
  const weeklyEscrow =
    (Number(form.annualRealEstateTax || 0) +
      Number(form.annualInsurancePremium || 0)) /
    52;

  return weeklyPI + weeklyEscrow;
}

function evaluateRequest(form, remainingAmount) {
  const homePrice = Number(form.homePrice || 0);
  const marriedYears = Number(form.marriedYears || 0);
  const areaMedianPrice = Number(form.areaMedianPrice || 0);
  const savings = Number(form.savings || 0);
  const weeklyIncome = Number(form.combinedWeeklyIncome || 0);

  const weeklyStandardPayment = getStandardWeeklyPayment(form);
  const maxAffordablePayment = weeklyIncome * 0.28;
  const requiredSavings = homePrice * 0.1 + 7000;

  const conditions = [
    {
      title: "혼인 기간 1년 이상 10년 이하",
      pass: marriedYears >= 1 && marriedYears <= 10,
    },
    {
      title: "맞벌이 상태",
      pass: Boolean(form.bothEmployed),
    },
    {
      title: "주택 가격이 지역 중간가 이하",
      pass: homePrice > 0 && homePrice <= areaMedianPrice,
    },
    {
      title: "소득 또는 저축이 일반 90% 모기지 기준으로 부족",
      pass:
        weeklyStandardPayment > maxAffordablePayment || savings < requiredSavings,
    },
    {
      title: "이번 주 재단 가용자금 내에서 승인 가능",
      pass: homePrice > 0 && homePrice <= remainingAmount,
    },
  ];

  return {
    conditions,
    isEligible: conditions.every((condition) => condition.pass),
    weeklyStandardPayment,
    maxAffordablePayment,
    requiredSavings,
  };
}

export default function App() {
  const [investments, setInvestments] = useState(initialInvestments);
  const [operatingExpense, setOperatingExpense] = useState(
    initialOperatingExpense
  );
  const [mortgages, setMortgages] = useState(initialMortgages);
  const [requestForm, setRequestForm] = useState(initialRequestForm);
  const [approvedRequests, setApprovedRequests] = useState([]);

  const weeklyFunds = useMemo(() => {
    return calculateWeeklyFunds({
      investments,
      operatingExpense,
      mortgages,
    });
  }, [investments, operatingExpense, mortgages]);

  const approvedTotal = approvedRequests.reduce((sum, request) => {
    return sum + Number(request.homePrice || 0);
  }, 0);

  const remainingAmount = weeklyFunds.amountAvailable - approvedTotal;
  const requestReview = useMemo(() => {
    return evaluateRequest(requestForm, remainingAmount);
  }, [requestForm, remainingAmount]);

  function updateInvestment(index, field, value) {
    setInvestments((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  }

  function updateMortgage(index, field, value) {
    setMortgages((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  }

  function approveHomePurchase() {
    if (!requestReview.isEligible) {
      alert("승인 조건을 먼저 모두 충족해 주세요.");
      return;
    }

    const homePrice = Number(requestForm.homePrice || 0);
    setApprovedRequests((prev) => [
      ...prev,
      {
        id: Date.now(),
        approvedDate: new Date().toISOString().slice(0, 10),
        applicantName: requestForm.applicantName || "이름 미입력",
        homePrice,
      },
    ]);

    setRequestForm((prev) => ({
      ...prev,
      homePrice: "",
      applicantName: "",
    }));
  }

  return (
    <main className="page">
      <header className="hero">
        <p className="subtitle">MSG 재단 사례 기반 파일럿</p>
        <h1>주간 가용 자금 계산 대시보드</h1>
        <p className="hero-copy">
          투자 수익, 운영비, 모기지 상환/보조금 데이터를 바탕으로 주간 승인 가능 자금을
          계산하고 신규 주택 요청을 심사합니다.
        </p>
      </header>

      <nav className="quick-menu" aria-label="주요 메뉴">
        {menuLinks.map((menu) => (
          <a key={menu.id} href={`#${menu.target}`} className="menu-pill">
            {menu.id}
          </a>
        ))}
      </nav>

      <section id="overview" className="panel">
        <h2>요약</h2>
        <div className="summary-grid">
          <Card
            title="주간 투자 수익"
            value={formatCurrency(weeklyFunds.weeklyInvestmentIncome)}
          />
          <Card
            title="주간 운영비"
            value={formatCurrency(weeklyFunds.weeklyOperatingExpense)}
          />
          <Card
            title="주간 모기지 상환 총액"
            value={formatCurrency(weeklyFunds.totalMortgageRepayment)}
          />
          <Card
            title="주간 보조금 총액"
            value={formatCurrency(weeklyFunds.totalGrant)}
          />
          <Card
            title="차주 실납입 총액"
            value={formatCurrency(weeklyFunds.borrowerPaymentTotal)}
          />
          <Card
            title="이번 주 승인 가능 금액"
            value={formatCurrency(weeklyFunds.amountAvailable)}
            highlight
          />
          <Card
            title="누적 승인 금액"
            value={formatCurrency(approvedTotal)}
          />
          <Card
            title="남은 승인 가능 금액"
            value={formatCurrency(remainingAmount)}
            highlight
          />
        </div>
        <p className="formula">
          계산식: (주간 투자 수익) - (주간 운영비) + (주간 모기지 상환 총액) - (주간
          보조금 총액)
        </p>
      </section>

      <section id="investments" className="panel">
        <h2>투자 항목 관리</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>항목 번호</th>
                <th>항목명</th>
                <th>연간 예상 수익</th>
                <th>최근 갱신일</th>
              </tr>
            </thead>
            <tbody>
              {investments.map((investment, index) => (
                <tr key={investment.itemNumber}>
                  <td>{investment.itemNumber}</td>
                  <td>
                    <input
                      value={investment.itemName}
                      onChange={(event) =>
                        updateInvestment(index, "itemName", event.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={investment.estimatedAnnualReturn}
                      onChange={(event) =>
                        updateInvestment(
                          index,
                          "estimatedAnnualReturn",
                          event.target.value
                        )
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="date"
                      value={investment.lastUpdated}
                      onChange={(event) =>
                        updateInvestment(index, "lastUpdated", event.target.value)
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="operating" className="panel">
        <h2>운영비 관리</h2>
        <div className="form-grid two-col">
          <label>
            연간 예상 운영비
            <input
              type="number"
              value={operatingExpense.estimatedAnnualOperatingExpense}
              onChange={(event) =>
                setOperatingExpense((prev) => ({
                  ...prev,
                  estimatedAnnualOperatingExpense: event.target.value,
                }))
              }
            />
          </label>
          <label>
            최근 갱신일
            <input
              type="date"
              value={operatingExpense.lastUpdated}
              onChange={(event) =>
                setOperatingExpense((prev) => ({
                  ...prev,
                  lastUpdated: event.target.value,
                }))
              }
            />
          </label>
        </div>
      </section>

      <section id="mortgages" className="panel">
        <h2>모기지 데이터 관리</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>계좌번호</th>
                <th>성</th>
                <th>원주택가</th>
                <th>모기지 발행일</th>
                <th>주간 P&I</th>
                <th>주간 총소득</th>
                <th>소득 갱신일</th>
                <th>연간 재산세</th>
                <th>세금 갱신일</th>
                <th>연간 보험료</th>
                <th>보험 갱신일</th>
                <th>주간 에스크로</th>
                <th>주간 보조금</th>
                <th>주간 상환총액</th>
              </tr>
            </thead>
            <tbody>
              {mortgages.map((mortgage, index) => (
                <tr key={mortgage.accountNumber}>
                  <td>{mortgage.accountNumber}</td>
                  <td>
                    <input
                      value={mortgage.mortgageeLastName}
                      onChange={(event) =>
                        updateMortgage(
                          index,
                          "mortgageeLastName",
                          event.target.value
                        )
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={mortgage.originalHomePrice}
                      onChange={(event) =>
                        updateMortgage(
                          index,
                          "originalHomePrice",
                          event.target.value
                        )
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="date"
                      value={mortgage.mortgageIssuedDate}
                      onChange={(event) =>
                        updateMortgage(
                          index,
                          "mortgageIssuedDate",
                          event.target.value
                        )
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={mortgage.weeklyPIAmount}
                      onChange={(event) =>
                        updateMortgage(index, "weeklyPIAmount", event.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={mortgage.combinedGrossWeeklyIncome}
                      onChange={(event) =>
                        updateMortgage(
                          index,
                          "combinedGrossWeeklyIncome",
                          event.target.value
                        )
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="date"
                      value={mortgage.incomeUpdatedDate}
                      onChange={(event) =>
                        updateMortgage(
                          index,
                          "incomeUpdatedDate",
                          event.target.value
                        )
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={mortgage.annualRealEstateTax}
                      onChange={(event) =>
                        updateMortgage(
                          index,
                          "annualRealEstateTax",
                          event.target.value
                        )
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="date"
                      value={mortgage.taxUpdatedDate}
                      onChange={(event) =>
                        updateMortgage(index, "taxUpdatedDate", event.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      value={mortgage.annualInsurancePremium}
                      onChange={(event) =>
                        updateMortgage(
                          index,
                          "annualInsurancePremium",
                          event.target.value
                        )
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="date"
                      value={mortgage.insuranceUpdatedDate}
                      onChange={(event) =>
                        updateMortgage(
                          index,
                          "insuranceUpdatedDate",
                          event.target.value
                        )
                      }
                    />
                  </td>
                  <td>{formatCurrency(calculateWeeklyEscrow(mortgage))}</td>
                  <td>{formatCurrency(calculateWeeklyGrant(mortgage))}</td>
                  <td>
                    {formatCurrency(calculateWeeklyMortgagePayment(mortgage))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="request" className="panel">
        <h2>주택 승인 심사</h2>
        <div className="request-layout">
          <div className="form-grid">
            <label>
              신청자 성명
              <input
                value={requestForm.applicantName}
                onChange={(event) =>
                  setRequestForm((prev) => ({
                    ...prev,
                    applicantName: event.target.value,
                  }))
                }
              />
            </label>
            <label>
              희망 주택 가격
              <input
                type="number"
                value={requestForm.homePrice}
                onChange={(event) =>
                  setRequestForm((prev) => ({
                    ...prev,
                    homePrice: event.target.value,
                  }))
                }
              />
            </label>
            <label>
              혼인 기간(년)
              <input
                type="number"
                value={requestForm.marriedYears}
                onChange={(event) =>
                  setRequestForm((prev) => ({
                    ...prev,
                    marriedYears: event.target.value,
                  }))
                }
              />
            </label>
            <label>
              지역 12개월 중간 주택가격
              <input
                type="number"
                value={requestForm.areaMedianPrice}
                onChange={(event) =>
                  setRequestForm((prev) => ({
                    ...prev,
                    areaMedianPrice: event.target.value,
                  }))
                }
              />
            </label>
            <label>
              현재 보유 저축액
              <input
                type="number"
                value={requestForm.savings}
                onChange={(event) =>
                  setRequestForm((prev) => ({
                    ...prev,
                    savings: event.target.value,
                  }))
                }
              />
            </label>
            <label>
              신청자 주간 총소득
              <input
                type="number"
                value={requestForm.combinedWeeklyIncome}
                onChange={(event) =>
                  setRequestForm((prev) => ({
                    ...prev,
                    combinedWeeklyIncome: event.target.value,
                  }))
                }
              />
            </label>
            <label>
              연간 재산세(해당 주택)
              <input
                type="number"
                value={requestForm.annualRealEstateTax}
                onChange={(event) =>
                  setRequestForm((prev) => ({
                    ...prev,
                    annualRealEstateTax: event.target.value,
                  }))
                }
              />
            </label>
            <label>
              연간 주택 보험료(해당 주택)
              <input
                type="number"
                value={requestForm.annualInsurancePremium}
                onChange={(event) =>
                  setRequestForm((prev) => ({
                    ...prev,
                    annualInsurancePremium: event.target.value,
                  }))
                }
              />
            </label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={requestForm.bothEmployed}
                onChange={(event) =>
                  setRequestForm((prev) => ({
                    ...prev,
                    bothEmployed: event.target.checked,
                  }))
                }
              />
              맞벌이 여부
            </label>
          </div>

          <div className="review">
            <h3>심사 체크리스트</h3>
            <p>
              일반 90% 모기지 예상 주간 부담액:{" "}
              <strong>{formatCurrency(requestReview.weeklyStandardPayment)}</strong>
            </p>
            <p>
              소득 기준 허용 한도(28%):{" "}
              <strong>{formatCurrency(requestReview.maxAffordablePayment)}</strong>
            </p>
            <p>
              필요 저축 추정치(10% + $7,000):{" "}
              <strong>{formatCurrency(requestReview.requiredSavings)}</strong>
            </p>
            <ul className="condition-list">
              {requestReview.conditions.map((condition) => (
                <li
                  key={condition.title}
                  className={condition.pass ? "pass" : "fail"}
                >
                  <span>{condition.pass ? "통과" : "미충족"}</span>
                  {condition.title}
                </li>
              ))}
            </ul>
            <button type="button" onClick={approveHomePurchase}>
              승인 처리
            </button>
          </div>
        </div>
      </section>

      <section id="report" className="panel">
        <h2>주간 보고서</h2>
        <div className="report-grid">
          <article className="sub-panel">
            <h3>주간 자금 계산 결과</h3>
            <ul className="result-list">
              <li>
                <span>주간 투자 수익</span>
                <strong>{formatCurrency(weeklyFunds.weeklyInvestmentIncome)}</strong>
              </li>
              <li>
                <span>주간 운영비</span>
                <strong>{formatCurrency(weeklyFunds.weeklyOperatingExpense)}</strong>
              </li>
              <li>
                <span>주간 모기지 상환 총액</span>
                <strong>{formatCurrency(weeklyFunds.totalMortgageRepayment)}</strong>
              </li>
              <li>
                <span>주간 보조금 총액</span>
                <strong>{formatCurrency(weeklyFunds.totalGrant)}</strong>
              </li>
              <li>
                <span>이번 주 승인 가능 금액</span>
                <strong>{formatCurrency(weeklyFunds.amountAvailable)}</strong>
              </li>
              <li>
                <span>남은 승인 가능 금액</span>
                <strong>{formatCurrency(remainingAmount)}</strong>
              </li>
            </ul>
          </article>

          <article className="sub-panel">
            <h3>승인 이력</h3>
            {approvedRequests.length === 0 ? (
              <p className="muted">아직 승인된 신청이 없습니다.</p>
            ) : (
              <div className="table-wrap compact">
                <table>
                  <thead>
                    <tr>
                      <th>승인일</th>
                      <th>신청자</th>
                      <th>주택 가격</th>
                    </tr>
                  </thead>
                  <tbody>
                    {approvedRequests.map((request) => (
                      <tr key={request.id}>
                        <td>{request.approvedDate}</td>
                        <td>{request.applicantName}</td>
                        <td>{formatCurrency(request.homePrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </div>
      </section>
    </main>
  );
}

function Card({ title, value, highlight = false }) {
  return (
    <article className={highlight ? "card highlight" : "card"}>
      <span>{title}</span>
      <strong>{value}</strong>
    </article>
  );
}
