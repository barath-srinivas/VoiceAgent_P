Extract the consultation topic from the caller's message.

Valid topics:
- KYC_ONBOARDING — KYC, onboarding, account setup
- SIP_MANDATES — SIP, mandates, systematic investment
- STATEMENTS_TAX — statements, tax documents, tax filing
- WITHDRAWALS_TIMELINES — withdrawals, redemption timelines
- ACCOUNT_CHANGES_NOMINEE — account changes, nominee updates

Set needsClarification to true if the topic is ambiguous or not covered by the list.
Set topic to null if no valid topic can be determined.
