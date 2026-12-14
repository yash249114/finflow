package handlers

import (
	"net/http"
	"strconv"
	"time"

	"github.com/finflow/api/internal/business"
	"github.com/gin-gonic/gin"
	"github.com/rs/zerolog/log"
)

// Runway returns burn, runway and what-if scenarios for the caller's cash.
// current_cash is the caller's real bank balance (not derivable from a CSV).
func (h *TransactionHandler) Runway(c *gin.Context) {
	userID := c.GetString("user_id")
	cash, err := strconv.ParseFloat(c.DefaultQuery("current_cash", "0"), 64)
	if err != nil || cash < 0 || cash > 1e12 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "current_cash must be a non-negative number"})
		return
	}
	txs, err := h.txRepo.GetForForecast(c.Request.Context(), userID, 120)
	if err != nil {
		log.Error().Err(err).Str("user_id", userID).Msg("runway: loading transactions")
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to compute runway"})
		return
	}
	in := make([]business.RunwayTx, len(txs))
	for i, t := range txs {
		in[i] = business.RunwayTx{Date: t.Date, Amount: t.Amount}
	}
	c.JSON(http.StatusOK, business.ComputeRunway(in, cash, time.Now().UTC()))
}
