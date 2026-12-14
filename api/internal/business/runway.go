package business

import (
	"math"
	"sort"
	"time"
)

type RunwayTx struct {
	Date   string
	Amount float64
}

type RunwayScenario struct {
	Name         string    `json:"name"`
	RunwayMonths *float64  `json:"runway_months"`
	ZeroDate     *string   `json:"zero_date"`
	Path         []float64 `json:"path"`
}

type RunwayReport struct {
	CurrentCash   float64          `json:"current_cash"`
	MonthlyIncome float64          `json:"monthly_income"`
	MonthlyBurn   float64          `json:"monthly_burn"`
	NetBurn       float64          `json:"net_burn"`
	MonthsUsed    int              `json:"months_used"`
	Status        string           `json:"status"`
	Scenarios     []RunwayScenario `json:"scenarios"`
}

const runwayHorizon = 12

func ComputeRunway(txs []RunwayTx, currentCash float64, now time.Time) RunwayReport {
	type agg struct{ in, out float64 }
	months := map[string]*agg{}
	for _, t := range txs {
		d, err := time.Parse("2006-01-02", t.Date)
		if err != nil || t.Amount == 0 {
			continue
		}
		k := d.Format("2006-01")
		a := months[k]
		if a == nil {
			a = &agg{}
			months[k] = a
		}
		if t.Amount > 0 {
			a.in += t.Amount
		} else {
			a.out += -t.Amount
		}
	}
	keys := make([]string, 0, len(months))
	for k := range months {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	if len(keys) > 3 {
		keys = keys[len(keys)-3:]
	}
	var in, out float64
	for _, k := range keys {
		in += months[k].in
		out += months[k].out
	}
	r := RunwayReport{CurrentCash: currentCash, MonthsUsed: len(keys)}
	if len(keys) > 0 {
		r.MonthlyIncome = round2(in / float64(len(keys)))
		r.MonthlyBurn = round2(out / float64(len(keys)))
	}
	r.NetBurn = round2(r.MonthlyBurn - r.MonthlyIncome)

	defs := []struct {
		name         string
		incomeFactor float64
		burnFactor   float64
	}{
		{"Baseline", 1, 1},
		{"Cut expenses 15%", 1, 0.85},
		{"Revenue +20%", 1.2, 1},
		{"Revenue -20%", 0.8, 1},
	}
	for _, d := range defs {
		r.Scenarios = append(r.Scenarios, runScenario(d.name, currentCash, r.MonthlyIncome*d.incomeFactor, r.MonthlyBurn*d.burnFactor, now))
	}

	base := r.Scenarios[0].RunwayMonths
	switch {
	case len(keys) == 0:
		r.Status = "no_data"
	case currentCash <= 0:
		r.Status = "critical"
	case base == nil:
		r.Status = "sustainable"
	case *base < 3:
		r.Status = "critical"
	case *base < 6:
		r.Status = "warning"
	default:
		r.Status = "healthy"
	}
	return r
}

func runScenario(name string, cash, income, burn float64, now time.Time) RunwayScenario {
	s := RunwayScenario{Name: name, Path: make([]float64, 0, runwayHorizon+1)}
	net := burn - income
	s.Path = append(s.Path, round2(cash))
	for i := 1; i <= runwayHorizon; i++ {
		s.Path = append(s.Path, round2(cash-net*float64(i)))
	}
	if cash <= 0 {
		m := 0.0
		s.RunwayMonths = &m
		z := now.Format("2006-01-02")
		s.ZeroDate = &z
		return s
	}
	if net > 0 {
		m := math.Round(cash/net*10) / 10
		s.RunwayMonths = &m
		z := now.AddDate(0, 0, int(cash/net*30.4375)).Format("2006-01-02")
		s.ZeroDate = &z
	}
	return s
}

func round2(v float64) float64 { return math.Round(v*100) / 100 }
