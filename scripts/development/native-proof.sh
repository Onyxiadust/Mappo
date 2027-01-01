# Sourced only in steps that produce or validate the versioned native proof formats.
# Their "attempt" key denotes the plan. Scope this compatibility mapping to the
# child process. The runner, artifact names and receipts keep the real attempt.
proof_node() {
  [[ ${MAPPO_PLAN_ATTEMPT:-} =~ ^[1-9][0-9]*$ && ${GITHUB_RUN_ATTEMPT:-} =~ ^[1-9][0-9]*$ ]] &&
    (( MAPPO_PLAN_ATTEMPT <= GITHUB_RUN_ATTEMPT )) || return 1
  MAPPO_EXECUTION_ATTEMPT="$GITHUB_RUN_ATTEMPT" GITHUB_RUN_ATTEMPT="$MAPPO_PLAN_ATTEMPT" command node "$@"
}
