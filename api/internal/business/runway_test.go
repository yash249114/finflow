package business

import (
	"testing"
	"time"
)

var now = time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC)

func TestRunwayBurning(t *testing.T) {
	txs := []RunwayTx{
		{"2026-10-05", 1000}, {"2026-10-10", -3000},
		{"2026-11-05", 1000}, {"2026-11-10", -3000},
	}
	r := ComputeRunway(txs, 10000, now)
	if r.NetBurn != 2000 || r.MonthsUsed != 2 {
		t.Fatalf("net=%v months=%d", r.NetBurn, r.MonthsUsed)
	}
	if rm := r.Scenarios[0].RunwayMonths; rm == nil || *rm != 5 {
		t.Fatalf("runway=%v", rm)
	}
	if r.Status != "warning" {
		t.Fatalf("status=%s", r.Status)
	}
	if len(r.Scenarios[0].Path) != 13 {
		t.Fatal("path length")
	}
}

func TestRunwaySustainable(t *testing.T) {
	r := ComputeRunway([]RunwayTx{{"2026-11-01", 5000}, {"2026-11-02", -1000}}, 100, now)
	if r.Status != "sustainable" || r.Scenarios[0].RunwayMonths != nil {
		t.Fatalf("%+v", r)
	}
}

func TestRunwayNoData(t *testing.T) {
	if r := ComputeRunway(nil, 500, now); r.Status != "no_data" {
		t.Fatal(r.Status)
	}
}

func TestRunwayZeroCash(t *testing.T) {
	r := ComputeRunway([]RunwayTx{{"2026-11-01", -100}}, 0, now)
	if r.Status != "critical" {
		t.Fatal(r.Status)
	}
}
