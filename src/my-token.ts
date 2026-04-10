import { Address, BigInt, ethereum } from "@graphprotocol/graph-ts";
import { Transfer as TransferEvent } from "../generated/MyToken/MyToken";
import { Transfer, User, BalanceSnapshot } from "../generated/schema";

const ADDRESS_ZERO = "0x0000000000000000000000000000000000000000";

export function handleTransfer(event: TransferEvent): void {
  let entity = new Transfer(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  );
  let fromUser = User.load(event.params.from.toHex());
  if (!fromUser) {
    fromUser = new User(event.params.from.toHex());
    fromUser.balance = BigInt.fromI32(0);
    fromUser.save();
  }
  let toUser = User.load(event.params.to.toHex());
  if (!toUser) {
    toUser = new User(event.params.to.toHex());
    toUser.balance = BigInt.fromI32(0);
    toUser.save();
  }
  entity.from = fromUser.id;
  entity.to = toUser.id;
  entity.value = event.params.value;
  entity.blockNumber = event.block.number;
  entity.blockTimestamp = event.block.timestamp;
  entity.transactionHash = event.transaction.hash;

  entity.save();

  updateUserBalance(event.params.from, event.params.to, event.params.value);

  createBalanceSnapshot(event.params.from, event.block);
  createBalanceSnapshot(event.params.to, event.block);
}

function createBalanceSnapshot(
  userAddress: Address,
  block: ethereum.Block,
): void {
  if (userAddress.toHex() == ADDRESS_ZERO) {
    return;
  }
  let user = User.load(userAddress.toHex());
  if (!user) {
    return;
  }
  let snapshotId = userAddress.toHex() + "-" + block.number.toString();
  let snapshot = new BalanceSnapshot(snapshotId);
  snapshot.user = user.id;
  snapshot.balance = user.balance;
  snapshot.blockNumber = block.number;
  snapshot.blockNumberTimestamp = block.timestamp;
  snapshot.save();
}

function updateUserBalance(from: Address, to: Address, value: BigInt): void {
  if (from.toHex() != ADDRESS_ZERO) {
    let userFrom = User.load(from.toHex());
    if (!userFrom) {
      userFrom = new User(from.toHex());
      userFrom.balance = BigInt.fromI32(0);
    }

    userFrom.balance = userFrom.balance.minus(value);
    userFrom.save();
  }
  if (to.toHex() != ADDRESS_ZERO) {
    let userTo = User.load(to.toHex());
    if (!userTo) {
      userTo = new User(to.toHex());
      userTo.balance = BigInt.fromI32(0);
    }

    userTo.balance = userTo.balance.plus(value);
    userTo.save();
  }
}
