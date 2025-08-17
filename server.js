const express = require("express");
const axios = require("axios");

const app = express();
const PORT = 3000;

const QUICKNODE_URL =
  "https://special-skilled-asphalt.btc.quiknode.pro/561fd2c26a71d3115a74ee2dae69d652bb8c084b/";

async function rpcCall(method, params = []) {
  const res = await axios.post(
    QUICKNODE_URL,
    { jsonrpc: "2.0", id: 1, method, params },
    { headers: { "Content-Type": "application/json" } }
  );
  return res.data.result;
}

async function getTop10TransactionsLastHour() {
  const now = Math.floor(Date.now() / 1000);
  const oneHourAgo = now - 3600;

  const latestHeight = await rpcCall("getblockcount");

  const avgBlockTime = 600; 
  const blocksNeeded = Math.ceil(3600 / avgBlockTime) + 2; 
  const blocksToCheck = [];

  for (let i = 0; i < blocksNeeded; i++) {
    blocksToCheck.push(latestHeight - i);
  }

  let txs = [];

  for (let height of blocksToCheck) {
    const hash = await rpcCall("getblockhash", [height]);
    const block = await rpcCall("getblock", [hash, 2]); 

    if (block.time >= oneHourAgo && block.time <= now) {
      for (let tx of block.tx) {
        if (tx.vin && tx.vin[0] && tx.vin[0].coinbase) continue;

        const amount = tx.vout.reduce((sum, v) => sum + (v.value || 0), 0);

        txs.push({
          txid: tx.txid,
          amount,
          time: block.time,
          blockHeight: height,
        });
      }
    }
  }

  return txs.sort((a, b) => b.amount - a.amount).slice(0, 10);
}

app.get("/top10", async (req, res) => {
  try {
    const result = await getTop10TransactionsLastHour();
    res.json(result);
  } catch (err) {
    console.error(
      err.response && err.response.data ? err.response.data : err.message
    );
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Bitcoin mainnet server running at http://localhost:${PORT}`);
});
