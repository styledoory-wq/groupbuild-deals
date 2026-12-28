# GroupBuild staging restore — review only

## Scope and current state (2026-12-27)
- Existing empty staging project: GroupBuild Migration Staging, `baxsyiwvnfusxfiqcutr`.
- Original project configured in repository: `jelgyosxolwngdiykswr`. **Never apply this plan to original production.**
- Read-only checks verified staging has 0 public tables, 0 auth users, 0 storage buckets and no migration history. A requested staging write was rejected before execution; subsequent checks confirmed 0 tables and no history.
- Source: 186 chronological SQL files from GitHub QA branch, discovered via Lovable's file inventory. All 186 retrieved. This is repository migration history, not a verified current production database snapshot. Original project access is unavailable.
- No customer database, secrets, email or payment credentials were copied. No deployment or billing change was made.

## Safety review before any restore
- Explicit owner approval for schema changes in **this existing staging project only** is required. Confirm project ID and emptiness again before proceeding.
- Do not restore actual auth accounts, customer rows, payment tokens, storage uploads, or production secrets. Review any other seed data for identifying information before loading.
- Seven migration files identified for staging-only adjustments (below); review each change before applying. Never change original migration files used by production. Preserve schema DDL in the QA seed file but omit the account-specific QA block.
- Do not enable any cron schedules, payment gateways, outbound email/push or external webhook in staging until isolated test configuration is independently verified. The production dispatch URL in historical SQL must not be used in staging.
- Apply migrations in chronological order with transaction boundaries appropriate to enum ALTER TYPE ADD VALUE and extensions. Stop on error, inspect, and record exactly what was applied. No blind retries, dropping schemas, or migration history repair.
- Check security advisors, RLS, grants, security-definer functions, storage policies, and minimum privileges before connecting any preview.

## Verification gates
1. Compare stage tables, columns, functions and RLS against generated `src/integrations/supabase/types.ts`; note schema drift.
2. Create only synthetic test accounts and synthetic supplier/ resident profiles. Verify users cannot read another supplier's private data.
3. Verify supplier onboarding, draft preservation, approval, notification queue (no real outbound delivery), and resident registration.
4. Verify offer creation as draft, areas, publish, visibility, pricing tiers, editing, and deal joining. Test payment flow only in sandbox, never charge a real payment method.
5. Verify full web, supplier and resident builds and mobile layouts; no production merge until checks pass.
6. Connect a private preview explicitly to staging. Reconfirm original domain and app build untouched.

## Staging-only changes identified
- `20260429073730_9a05627a-2339-48ba-86eb-860cba3695f6.sql`: skip live-account-only repair
- `20260429173208_58ee0409-a8cc-47f5-8d60-a4859ad2c0cd.sql`: skip live-account-only repair
- `20260524162038_8028c916-e029-438a-82a5-90f6150d6749.sql`: skip cron schedules
- `20260525085221_4d2de6f2-cd5a-43c5-a9e5-b785357524f2.sql`: skip QA seed with old account IDs
- `20260530204116_8cb250fe-347c-4864-b07c-f473f89b03ae.sql`: skip cron schedules
- `20260530214746_4288ed90-044f-468b-8a5e-a1c1ddfbf76b.sql`: skip cron schedules
- `20260701095846_088434c4-d0ac-4aa5-bf04-77b704a66530.sql`: redirect production function URL to staging

## Migration manifest (immutable source blob SHAs)
1. `20260428064554_8bfea7b6-90f5-47e1-91e3-cd1f18423316.sql` — `9528e3a04b0755a9eb4fc7b4be3123d17b6b8797`
2. `20260428093246_40e3dda9-ebd4-475b-a26c-b8f66ed08039.sql` — `e1f9b5697f74a1ccaa9d4b1cb33bdfcd20456de8`
3. `20260428095845_e0997df7-cae0-454c-aadb-9afdf8e7197a.sql` — `bf1e52b7a344bdd95f747e71651ddc0d36623fd3`
4. `20260428180648_c2e9cb4c-5dab-4c64-b7a1-6c42cb04ed68.sql` — `06f4b05dd8c3aa41bb9deee5ef219cc8b2c2196f`
5. `20260428184412_93bc78f6-7d6b-4f7f-8c31-7c859fb73e70.sql` — `05f95465c5af8155a102630915d0e4361b5553e6`
6. `20260429042202_0c7d1ce0-4e2f-4985-a1fb-3c77aa148094.sql` — `7f11ce5d6d7aef222949aec633c268fbfd34df8c`
7. `20260429073730_9a05627a-2339-48ba-86eb-860cba3695f6.sql` — `97221a4107c2dad2fc81b75292e2e25eb19139a4` — skip live-account-only repair
8. `20260429080252_20ccbf34-33da-4fed-aacf-2d56faaf6404.sql` — `054972f34f54a2dc66409a36b9b3ee1b0a143312`
9. `20260429085514_135900fe-1bfe-4b7d-af1b-ad768dd3de2d.sql` — `026ad522dffddd01cb6da9b06e0a386bd8119c97`
10. `20260429085533_38e33704-e312-4e33-bb51-76aa500ee887.sql` — `ff58d30c4840b9f1e056b96a600fc32b5dad6601`
11. `20260429090002_0dd77e8c-9a8d-4533-b5bc-bc36798b2787.sql` — `ef85e94648bdc2e5b64f07d7a91a5f3c6b509c4f`
12. `20260429092708_fd479c62-d554-48c8-b454-1f413c294dd9.sql` — `745cdcb04b952d30a9868919505d60a80eeffdea`
13. `20260429104908_a50d5ba7-baaf-4b9c-8a70-f0d85724eb92.sql` — `ec7ef93e3aadfd11cabf388ef62b5f5af6cfb891`
14. `20260429163800_51fab7cf-7367-4b9c-9fc1-b17afc13ffc8.sql` — `11670d96ded192753cd388f4fb1c092d96ecc832`
15. `20260429173208_58ee0409-a8cc-47f5-8d60-a4859ad2c0cd.sql` — `10024a154321389dee4c4c45472b9c932eebebbf` — skip live-account-only repair
16. `20260429174124_9504b6d9-f12c-471d-8cb7-2c1e04b4a3dc.sql` — `1573708057769d134b26175e0070294ebaee1b1a`
17. `20260429175440_b8786dc0-c9d0-4b12-914a-5304a7ea4f48.sql` — `b8b52742e7b019219a07978aa04796fa6de0255c`
18. `20260429193540_358cf2df-05e3-470c-91c8-a75d5b047e2e.sql` — `9904e467245e84b48c4c36911059833ff6063468`
19. `20260429194246_f5d7d4c5-2f9e-4657-977e-dd77831bd2c1.sql` — `8ebeaf1db8c41e9bd5889802a5d56dd83ddaaccd`
20. `20260429202241_21706812-865c-4e44-9cd0-878143412ef1.sql` — `38f33e6677ef78b898db9531a65e05679281b32a`
21. `20260430034032_e0f652a5-20c2-4edb-b73b-6f2fe576384f.sql` — `47f95aeb8211fc67f1cf9ad74d289f7fae69a8da`
22. `20260430043029_18651224-962f-4b62-b27f-ac13e839184b.sql` — `6561f56af4a43a72b5fd5d6ba13bde93f15bd319`
23. `20260430233613_b08214e4-36b1-439b-b5dd-f6421db78ebd.sql` — `1e03558fd7b82eccf781ea08e9518d7f4cf70129`
24. `20260501161110_75038c2e-07f2-4ac2-b270-014211dab823.sql` — `ebd151e01c23315d39294b6c078a421529b053d0`
25. `20260503172444_1f1bc550-8ffc-4a7e-9dc4-70ba2bd365e1.sql` — `0ed3f466f8d65d657777046fb14cfda7038fdc29`
26. `20260503172457_0c3efb5e-0cb6-4ffa-aace-a87dc73e6dac.sql` — `e5943b13af7abbcbe004ad60493e8de16aaea4ac`
27. `20260503182410_df16f557-6ce9-4397-bb5f-78ff7e356eb1.sql` — `607c9a9e4b220e6f16eb17c9ece22666d9cf1ae4`
28. `20260504043513_45949099-ce5f-4de0-806d-50abd04c354b.sql` — `55f76cdd1552da5b7355de8ff82f7138ab4cbbf9`
29. `20260504061712_3b980aec-afe8-430d-bf86-8236ddc44bf3.sql` — `c22b6c9ff8c472633d50f2cc323b5435ec196dcc`
30. `20260504061736_c564f514-5144-48ee-b051-34ec888f34cd.sql` — `dbe438c9f2c12e20507f6e9a9efd60e0f5e33600`
31. `20260504061827_5f6b6015-ac9b-479e-a7d6-4a309f068b3f.sql` — `a11b91cf634fd6f97211e459a818f15504cd6c4e`
32. `20260504063116_60229dc4-f010-4df5-b824-8697957a4b0e.sql` — `821d6491f2a8de9347fb8a7bcf4d8e532c022448`
33. `20260504063210_6cc38587-5964-4728-b30e-e3fb3cb34b29.sql` — `62e8bf7855ed206823ddb5535e255a9a2971ba67`
34. `20260504063231_0f97136e-2ad8-440d-91be-ac21b14f3564.sql` — `b73afcfb36dfe9ac3c86dcee9bea0a26e96f7f54`
35. `20260504063342_b8eb1a09-dd5c-4de7-bf41-477aa7e7d123.sql` — `b06159fcbc3ef9364cad3c4ab03b35a8c4843078`
36. `20260506150134_10509f45-be44-4200-8d90-a4e3f90cecea.sql` — `18d2a63a69f96f125dc6d9b911979f4c535dcfbe`
37. `20260506155259_d8c7eced-2134-4b92-9ca0-ba90dd4cc901.sql` — `e95f20606d27ab0b22fa002361b9317d08d704a0`
38. `20260506170319_2f993839-e792-4bc1-8890-2b0974bbdc9d.sql` — `a42fa6d42ba49fd5eac51ba22fde8501f9bfd5b1`
39. `20260506183239_dfdac805-9981-46cc-b059-6af5a4f63496.sql` — `185c8077833b34241831ecc2fb77c8fddd93241f`
40. `20260506184623_6ca51a0c-2d8c-450c-80e7-d60004df61b5.sql` — `e9aa728ec64ac2581d2a316c5d58fc627c7dc1ea`
41. `20260506190648_f464c412-17e9-49b1-a020-48a75adb20ef.sql` — `737256e7b2064018d20c9c1fe94f04ba640862a4`
42. `20260506221012_6f38a720-b154-4f3e-ba52-9f11a5724ae3.sql` — `b775ee2073e9ffab5d07a711eb548a68e68b7125`
43. `20260508081759_56e9e9ff-998c-4621-900f-32f3824c8bf0.sql` — `4adbdfc128c500058d9469fc1aae20a3e2876f9a`
44. `20260508114502_c402d3b1-6f65-4713-aa17-75d003a5c535.sql` — `c3785ca5f815ddae7787940a4581fee4e6da3438`
45. `20260508130549_2157739f-4950-4383-9e0f-264192a514c3.sql` — `d844aee74f682a52ae4b5872d0f19434be7ff2c8`
46. `20260509201806_6ec6a186-a3a4-4177-af26-fc66cc320513.sql` — `7c7d7f36ac2d08629ca46753d8521f91237d5db4`
47. `20260509205620_b981e9a4-2dbe-4852-8f2d-3799610a929b.sql` — `e612686531d70c4e54a23dbc68600cfa3f19c749`
48. `20260510225607_ef45866c-bf87-401d-bf23-b3801bd1fd69.sql` — `774eef8dfea8cbcc507bf466ed5c65e5931a7877`
49. `20260524115907_d64cef40-0a41-4696-a075-676570584737.sql` — `ceb50f975eadeae0214cacda5bb2e7ffc45d6ae7`
50. `20260524144604_16d217e4-55b9-40df-a28b-4545a956c687.sql` — `d7c58373be1bc1c1d85d78296f1af77b13f1815a`
51. `20260524162038_8028c916-e029-438a-82a5-90f6150d6749.sql` — `d0969dd360c4448c3fa33e498f41ddbfb6d7da74` — skip cron schedules
52. `20260524162453_c06f356c-a3bc-4dd2-add9-5c090981e5ff.sql` — `69a09aaa5d9687bfef78688575be2a9c30ffabaa`
53. `20260525083154_1969e1dd-3aa3-4e0f-b69f-bfe322c844c3.sql` — `5fce4563689bbb31127aba20356ebc602c8d43b8`
54. `20260525085221_4d2de6f2-cd5a-43c5-a9e5-b785357524f2.sql` — `9662fb4b1f6f93636992b15b6a20d154324fde8b` — skip QA seed with old account IDs
55. `20260530120000_supplier_leads_trash.sql` — `12f96e32f553474dee56b3018ab5aeb07927796e`
56. `20260530121000_claim_supplier_by_email.sql` — `39eed127c52cb379f202a03ef15dd67185052231`
57. `20260530122000_disable_supplier_leads_trash_restore.sql` — `1c6473da18c1ca637e86105d8d436adc4ec84007`
58. `20260530204116_8cb250fe-347c-4864-b07c-f473f89b03ae.sql` — `00df3a13512ac83a201e680aa0938643c4e50105` — skip cron schedules
59. `20260530214746_4288ed90-044f-468b-8a5e-a1c1ddfbf76b.sql` — `f543493e9ed41e9a956d19d56c49ca2658bea630` — skip cron schedules
60. `20260530215134_7f9b0477-67a3-42b2-ab9b-d96da2a58de5.sql` — `08fe7195c85dc1cd8178b4b80ed95047d636727f`
61. `20260530220125_92eb6d22-2e96-4445-96bc-38f8af61908f.sql` — `f29eb7196e0c43578f6eff75a1e468b319b726a1`
62. `20260530220643_4528ff29-3c6e-4d82-b27c-48c39711417b.sql` — `16eee4790c55070c28495e51c78c28e4b906dd35`
63. `20260530221213_226dca3d-16b4-408a-8fd8-363cdd548944.sql` — `97aefb9c7be8af345abdf765078e8b28e590d635`
64. `20260530221518_278b8fdf-b1a1-46a2-9500-027caf26204f.sql` — `ae41d4ed0ba98519e8ed07946c60091ce9a59911`
65. `20260530222532_461362a4-954a-4579-86b1-682c88fcdf7e.sql` — `fc8fa6170ead0b9b6d1e83a654d264a5e1d04a51`
66. `20260530222657_78f5bb8c-b6d3-40ba-b73f-ee78a3ee9dab.sql` — `6a2951871d328769c0236c982142e162388e2452`
67. `20260530222810_958e5a7a-660f-4ea4-9db0-47d403e4965d.sql` — `afa8e64f8456b046d386c0b7c7a6a9dc8b8e90f7`
68. `20260530231517_0cdb3327-bda6-4905-b264-f618fc0d5473.sql` — `43e120d0935187211b9202b0fa49a0820a02dd27`
69. `20260531190000_external_payment_lead_approval.sql` — `0b076f771ac65361aa05f1ffc7b47e3296f7f770`
70. `20260531193000_add_stripe_payment_provider.sql` — `b8e55b86d60ead7f8e4f2cdb44a6c1d5937dc8b7`
71. `20260531194000_deposit_fee_accounting.sql` — `5aee085db0725cd88e599c32d3b1155d25460e1e`
72. `20260531195000_add_grow_make_payment_provider.sql` — `7d2e04879fb1dcae63282d76f5f94afc8021017e`
73. `20260531200000_deposit_amount_limits.sql` — `90b2ee16a4fd2a8bd3e9c3e86d6356f2ef687bee`
74. `20260531205503_714072fe-0c79-4aa7-b8c7-b6e901bbc6c7.sql` — `55c75084b001b46459d9100296d8ddf2737419d4`
75. `20260531210020_19ad62be-1bbd-42e5-8a4a-692760980ca5.sql` — `de1567f38c5b600ff2e6e9e2f36937143f0d3450`
76. `20260601123144_72b06a5a-9d15-470c-af5d-ebeb1edb4b7f.sql` — `de3d625afa8d9ef3f379f63f6ee645d9b14490a0`
77. `20260603072242_d0c3b3f2-fdbb-43c9-a901-3c32593228f2.sql` — `7f8487cb3f0bca05c8cc10ebf314475ed015b1ec`
78. `20260605042024_50365850-f2aa-4f1c-8c62-cd97c1791b90.sql` — `3ec895fc39fc2359135f2da9a2128de1af6bc854`
79. `20260605042654_ff195314-297b-40cf-b83e-3fc254f15de9.sql` — `5f08fd7e706af330cd4d92eeba0d4943d46c1938`
80. `20260605135117_c5f4e942-7420-4dc0-bfb0-35939377adac.sql` — `ce12083fbc7edc57a03816bb065d8229228988fb`
81. `20260606212611_93d2821e-ecb0-46af-9f96-f04e6016601a.sql` — `f1ec6c6ec8cad2cfdc94379aa7d414b25ab1f591`
82. `20260607180107_854c37f2-8a91-416e-af1b-cdb84e140202.sql` — `2b972f5df89280989fe26e15bd1e6b45bd309b47`
83. `20260607180224_cb3dd625-ba41-40ea-a245-5aa458992240.sql` — `68d9f046cc6f311a6cf8d5a9fc526357cb01bab3`
84. `20260607180254_7716c03d-ce13-4a44-838a-249d4dbf6a70.sql` — `d78ecada41f8afbdb77240a8462ecfd8d3ba996d`
85. `20260607180544_907b5f7e-ef9e-4339-8ef9-0aa88c2c3658.sql` — `a5d309b49c03b06e2fc28a79db0fb32940e83113`
86. `20260607181827_789ccd3f-75bc-425c-9239-a8ab310c696c.sql` — `a6d82261d74526d3dc1deb13455a0360511cf1d0`
87. `20260607183952_f7a13ed8-4619-4615-a4ec-3e7a4c30360c.sql` — `4453c08a928e30862414db74cbd81394c7ba3a2f`
88. `20260607185915_176ca58b-c9a2-40f7-9bf7-bafacc82f89d.sql` — `b7688eb20d07cbb070349917e9e97950c9935611`
89. `20260615132034_2f2a190a-ec59-4dad-a530-47b74d07e5b6.sql` — `5f723a722d9d337bd7a7d50e4ab76b737cb0ba60`
90. `20260615193637_45a76744-285d-4069-9e0d-04cf49840d74.sql` — `6875f6b79e728ff85ae4ffaff68e02b94bd496e8`
91. `20260615194006_acb810b2-d940-4d5c-b88e-56b4cb6b81a7.sql` — `9db7974f30b8469e608ded391ba9ee43d3f4e940`
92. `20260615195009_43931447-2c7d-4801-8265-86626cd78db5.sql` — `05126c56018340183d4a14805bd69169f4250279`
93. `20260616133536_5625a816-dcc3-45cf-8d8f-588d03e5c508.sql` — `155330028cb13b108e56d3ec6f413d92798dcc58`
94. `20260617093436_4247bd1e-bf0a-47ed-986c-70af1862efee.sql` — `2a1f6c9dfe17ac97173207c7c1f183674bc589b6`
95. `20260617210153_ebc9e425-9191-4526-800b-806ac6875dc6.sql` — `1d64266ce2aa3c0e43a4bfa352ce08bb5b9dceef`
96. `20260617210226_dc30e498-055f-47cc-84ec-70486e7159db.sql` — `e9097d923298be7187c569247cf1bd964a66dce8`
97. `20260618035254_b6d8e79a-1cd9-41a4-9153-e6229a53972a.sql` — `a8fa86b7491371486cd2f9b924a661af0e6c24ee`
98. `20260618044144_06eafd4d-f9e1-4f1d-9901-654505b47932.sql` — `33130d0a666c88f2fec02389d05a8f87ceaabc27`
99. `20260618044649_0fbfb1bb-3619-4e11-8f66-9bb89f43dcdc.sql` — `14b8574827c09d16eb842a297472b1b2a892666f`
100. `20260618045457_ddecf1b6-033c-4b3a-9c52-5e7835358ad4.sql` — `61dbe52de563f560e299c07fbb2b08044482cd1f`
101. `20260618055906_18248dbd-b45f-4474-b83e-ef2c8525bffd.sql` — `a19c3ec30d4f0860547f6411f28b8fa0f13c5763`
102. `20260618061620_08e03ce0-4f32-42f9-bd87-f96b39a24183.sql` — `ce9fce55d42fb6d243c252793dc278478b47cf2d`
103. `20260618170350_db53b4be-db9b-4f3e-b1e5-dc855a0c4734.sql` — `77de28ba89176cb0ec9f35cdbbd1f6ee2c1c90bb`
104. `20260618202715_email_infra.sql` — `0aa11bba4ba0c4d95c42f37aaf957a1d007f7011`
105. `20260619133132_5d4eb888-ce7c-417d-a204-65c607e43d9b.sql` — `69fdaf90455ad52600c6ca1daf0844b89cc67c0e`
106. `20260619155352_2d0fc2ec-4a5c-4ab6-9aa4-a6f0521398c6.sql` — `41c6d706c073d256463015b15550907c30cbf130`
107. `20260621043214_781d704a-7752-421f-a2eb-72e2477f5854.sql` — `a828099fe851fab5062ff3169d02e3f7a65d840e`
108. `20260621062306_42928cf3-5055-4c26-bfe0-ec7e99ca6f0e.sql` — `0815ecc9d753ef23b2d0e0c9c632e2ee6c253e43`
109. `20260621073432_35103267-4574-4835-a622-c44180023f57.sql` — `908d9cca1f08b5224175987e7e56214447dc6e46`
110. `20260621101559_9cc3adc3-14d8-4fbc-b082-34525a4f7b36.sql` — `a144f699f9b4e3572b8299cddb92dbc99dca13cd`
111. `20260621102322_2f0bfb0b-5ec4-421e-8423-ba19c39a9129.sql` — `f850c213f3b38d1e63e786af2a78bdee2c4754fe`
112. `20260621102601_847cc2b2-f0a3-4f90-95e8-2ce02611c974.sql` — `748478f68e6140c3206ef5325212982fb76f977a`
113. `20260621103505_b5ef807e-450a-4618-bf9b-a131e41a58f8.sql` — `a1e0535f0bc65e42bb3b6f779d4ed99e4071fdd6`
114. `20260621192803_0ac3567c-5921-4693-8f24-e4147e90974c.sql` — `406cf0495bba643b3fcc9ad9062cf0f88ce9846c`
115. `20260622044206_228275e7-cc22-4e1c-a979-4332135775d2.sql` — `990dc5432499ee26918dfe6bd21cb250acca2c1e`
116. `20260623054103_83acaf9a-d87a-43fb-b19f-4923db8f9d3a.sql` — `bf0a03faf0e17b74c429bb28b2eb30e5d1487379`
117. `20260623055014_b317d052-1010-46a8-9c2a-2559559202ce.sql` — `da0062a006b60681d75e71526c04d706b77c129e`
118. `20260623064537_e94afd39-10d1-4c76-8939-751b4f49daaa.sql` — `a5352e026ef1d8de47de9a34fc12665da579faca`
119. `20260623161138_112736e4-83c5-4779-9491-b7676d0b7856.sql` — `6e505cf0239a9d08d88663a65c5ad8bd14a82a16`
120. `20260625064641_c25ed0c7-6e6a-455e-bfe1-1905ba88a276.sql` — `dc8b89dc7b6fb5ec283fc195933d085ab959afc7`
121. `20260625122946_21c2bf53-4537-44e7-82d0-8d17d7acd5e4.sql` — `91d39fc8ffecc0621eba92d58c48cf4b3d7186b8`
122. `20260625123217_a2d3b894-797d-413a-b3af-f75275753c61.sql` — `347a884d3f98a9be465d417a92b3c938e8c65181`
123. `20260630193554_6573b03f-33d1-443a-ad71-b2e54ee71cda.sql` — `c62a9c2f591b7f191fd7b4d55e6df6b04ee76bcd`
124. `20260701095208_49a419ff-28c9-44b1-a65f-594e24b10e03.sql` — `903289d050b23fc01e911230b97bcf917679a115`
125. `20260701095441_7f6a0368-dc18-4194-a46c-c719e7bfd07a.sql` — `b9c61021187b791e9ebba758944c68a001d7102d`
126. `20260701095846_088434c4-d0ac-4aa5-bf04-77b704a66530.sql` — `821bc34d1b364ef1c734f7b80b10206ca0900454` — redirect production function URL to staging
127. `20260701100440_986eedf5-b256-4373-b8bd-d7c5b3e38394.sql` — `84fae68603755b4638f6c5ed674d65292c6cb40b`
128. `20260701122730_dfbe7e77-4da6-434c-9a86-4e5e5888596e.sql` — `81a00e84b0124250488dc120319facfccdb3b180`
129. `20260702104427_24ba52a2-7eaa-4668-8b0d-ed9369a86ccd.sql` — `2ad5d731645c6b15ad8ed01de10d0411d042274f`
130. `20260702122901_ab1cebf1-48de-4a88-91e0-30d1deb7f951.sql` — `d47d095e297fc302aa1c753b8e7b279fb7203d06`
131. `20260702123417_65a54b06-bf57-49c2-b070-f23c79b995ed.sql` — `ee81fcf76c23002d0cd8ccf88e3a28d8356ccd99`
132. `20260704221628_35b9baed-990a-4f54-a5bd-c8559e42cb0d.sql` — `88ce1f9df4e5991c0c14265062bd3d4d2f3be353`
133. `20260704223623_4e7560a4-2b0b-4e77-b27a-2d905c0d24be.sql` — `d21f5291de9e14dea6946de2dc2411e881a6efad`
134. `20260704223703_3241bc66-64ec-4cf6-8d7a-6afb20eac99e.sql` — `43d852113830fe6a9184e30fd9d1671213964de3`
135. `20260704231013_aa0c96a8-88c8-4a97-b630-fcdca0bc1f50.sql` — `ebe1aad137e4771dedb41e10d266c65cafa07643`
136. `20260704231035_49face9d-4465-4097-a2a6-35ff5cef5f88.sql` — `3575e990c55ef84f1d4d64640026b1cdc7a7aa80`
137. `20260704231047_5e37b4e4-2a8c-4fcb-b126-ef7d7ca50a41.sql` — `90bc913038f602f2ff7b839ab9216a428b7f0bbb`
138. `20260705005507_d9e1cfed-1b07-46c8-b20c-cd72359f6664.sql` — `a6a99c59db71ae445d3eb205a29042d7fa141c95`
139. `20260705185602_7ec8ad4a-f77f-4193-8d94-c2ed5ee81f0a.sql` — `7bdddf565a831da5a779d9fa1314929378a27d07`
140. `20260705190953_a8eca0cc-065b-4cf4-be04-65680fbedc38.sql` — `fa81e9d1bdf59cf5e053649a3bf5cfe806ef2f43`
141. `20260707122824_c2fdefa2-742b-495d-8359-bca2bffe7756.sql` — `165ebed411081443a072c947d67c71ccafb0e19f`
142. `20260707130543_aac729e3-90cb-40c7-85a4-a22bb1e2188d.sql` — `59e9315e432ccc08f93a66f06b245b1eaee6a615`
143. `20260712130527_ec16981f-3f98-45a6-a9f0-0a5b5e0861fd.sql` — `2fa8b0f702e7d9a4923673a38c89c408d6723ca6`
144. `20260712135200_4284c3b6-8eaf-4b57-9012-e17efc617569.sql` — `6da49655f24a4348af24043a30114a9cb0f4628f`
145. `20260712141236_2a63a941-925f-4e93-b82b-babed1d4f09b.sql` — `2efef51f6f4c95f25b0eaec50348724ea01e2345`
146. `20260712145319_615f22ef-98dd-4d9e-824d-f775868bc39d.sql` — `a0ddc697bcaafb9532c0e5b0d162497c47a41cfb`
147. `20260713184715_2de959e9-c796-4819-b83f-c335f2ebb1d8.sql` — `204999b5635f3270ce1114c185ad6af805eeefb1`
148. `20260713184854_88f3bfc1-56e6-4971-91a4-2f249af84177.sql` — `f972d392e60588510699dd208c43e491833649b5`
149. `20260713185234_d5f3af92-465d-4ba5-bc6f-590cd3b36ea8.sql` — `925df33e9a74c740f9f9081951f02d56fa448f43`
150. `20260714085708_68a9a58e-1032-4c00-846e-0512b4b6abec.sql` — `74907de9fa5f5beec2fb72db26dc2d59a4b22171`
151. `20260714090623_cef325e7-2800-408d-8f70-a1183018624e.sql` — `065a2ad0a4906d8682aa76921aa5c6007036faa0`
152. `20260714091631_4f33d169-3955-46ff-ac4b-8a0b70678b13.sql` — `a7a91394e9db382e8550b3c18366a820c8ae5368`
153. `20260714091737_816f4eea-b9cb-4895-8129-0d5d43d1b4f8.sql` — `6dd5caeae399131e2d0d019647d74c8a46a9e0d4`
154. `20260714091812_fcbc86f9-08b9-419d-bf07-5eda9349eaab.sql` — `d076c046874ebd3592677a47be6313ba7b2dacb6`
155. `20260714103339_0c2472ee-2bfb-4295-8f00-23b887efbe59.sql` — `e8f98b9105f68bd2408c30e6c86908ecc5bac8e4`
156. `20260714104645_e1bc68c1-82f2-4157-803a-c56f6902843c.sql` — `d6ca1bfaaeaf6651209aa7c4ceac954b29f5777a`
157. `20260714113036_3f78336b-f7cb-4ebe-beb0-f36bbfe993d9.sql` — `71a15c0e3a401d608ffee46c7830f3076b38bb40`
158. `20260714124810_423e135c-60f3-4f3e-8ec8-b8818237339e.sql` — `5c860b5fb6a917e2585c6ea1fe900adf0681b9f7`
159. `20260714134144_9eb53aab-a87a-49d8-b6f9-5645d61ae130.sql` — `21b45391f01ffc8760273c708b618f6d08bee60f`
160. `20260721133811_b6a45f66-0988-4954-ac42-afce3179cded.sql` — `50c5d22f18cadcda7d53c4e24d385a546bd20789`
161. `20260802120000_platform_fees_participation.sql` — `d97694e9fd5e7aac91aa9314a597fa72049eedfd`
162. `20260802133002_487a93bb-bebe-43d6-809e-fca9ddef5622.sql` — `6de8efc0012cf69898c524d0918564be9e4fa125`
163. `20260802133131_68febddf-5656-4c27-8d9e-2355f1341bb8.sql` — `583e4f3e2c03a79ac858eae9e36e21631e15d66c`
164. `20260802143707_0011f2d4-8eb3-46b1-9b43-993bbf9f9b8d.sql` — `b3be5b5e5912df1e34960c02e66fddc0f90c31fd`
165. `20260802144036_8f62f4f6-a785-4e6c-baed-e9f3115f0fe4.sql` — `e696c52c7d8dc0218111967feeb8f3711f6925d4`
166. `20260802144101_8a882411-9aa9-4d89-a165-60668b0ae02a.sql` — `191acc26786721ebbd9f4ea65eae68737ebe6713`
167. `20260802144208_47ffbcf4-bb30-4344-a747-fd5f3bdaa3f1.sql` — `d11d494a66a0adf0c7aeeadf08ba5055ece48ee5`
168. `20260802203431_b4d4bc44-71e2-42c8-97b6-d934b575c85a.sql` — `94bf0c4af929b45b274d2ffdbcff8d42b08cfdc0`
169. `20260803072658_343e02c8-091e-40ed-b966-dfca678fcff8.sql` — `dd93b1af6de4c8bc45cd4531c32ec5c0143c8468`
170. `20260803113031_c6e5a115-a813-498e-9d9f-917844baf3c6.sql` — `ad6bb80bc5203319e8cd29c72389f239593e3a72`
171. `20260803123032_ba2b0cda-41a1-4145-a4fc-993eb801ece6.sql` — `23a632a15a29042c2b65cb3e5536b2c73356ae57`
172. `20260803123505_455f36bb-bdd3-431c-97f8-4e14554ca475.sql` — `cfd9aeba3cf32825bcb6180fcd08f9179bc08282`
173. `20260803165956_b22244e2-0ed9-43ce-bbc8-d6857482259d.sql` — `9a3f0c5d467e1fad911fdb6673ffc4b4cf92573e`
174. `20260803171818_9dd51540-6452-4a7f-aa9f-b156073c0373.sql` — `07bcaa5bdc304a77a78f604a733176290a0ff9b9`
175. `20260803174628_b1970cd2-56a0-4a6e-bffb-447c8110037e.sql` — `00691e83c3e0daf539513729fe33493eccb15a4a`
176. `20260803175957_773dba97-3f43-4db2-8068-2ab44fbdc480.sql` — `b2557a4ba761b8fd40ca52d3586904c7604d1a3f`
177. `20260804204925_supplier_referral_credits.sql` — `789fcfe04ac7ca78e68907b12d75d65d332a77cf`
178. `20260804212000_referral_code_fallback_patch.sql` — `d5e2faa4c6515babb5b00ba7a9960261dcf120f9`
179. `20260806094149_218b98d6-77c7-4273-85b8-3ef6a245eba9.sql` — `e16fe303a4e8f0e2490f35638ae26346751c2817`
180. `20260806101608_4c7c05a2-66ce-4b01-9074-099aba6ff4ca.sql` — `ef013c01f27f42f821e01aab38129519544d547b`
181. `20260831110732_71af73b1-0dff-4f37-b813-40a3e37573a9.sql` — `83f496d1f22afea738566507b4cb8b4758838898`
182. `20260831143000_deal_participation_fee_overrides.sql` — `57d93604ec1d214e3360857d3b49ed825d92aace`
183. `20260901060000_global_participation_fee_master_override.sql` — `8ecbb440795d0c644c96e108db6954b19fd51989`
184. `20260901213000_repair_deal_participation_fee_controls.sql` — `d552c1da034b11c6c7faf08528405f786f64a603`
185. `20260902061000_restore_joining_and_fee_mode_access.sql` — `de0487a9183d3b86e96d9ff8c83bf9d14e73a9f4`
186. `20261209144956_harden_analytics_and_project_image_policies.sql` — `536c08b79df7841fc1292c14b7a058c861a5e0dc`


## 2026-12-28 — staging restore execution (partial; not production-ready)

Target: `baxsyiwvnfusxfiqcutr` only. Original production project was not mutated. No new server was purchased.

- Source files 1–154 processed in 22 committed batches, with the staging-specific substitutions below.
- Source files 155–186 were not replayed in full: the attempted batch 155–163 was blocked because it included broad public access, anonymous writes, and financial-state changes. Two separate, restricted structural-only migrations succeeded; they do not install the original business logic, grants, functions, seed values, triggers, or all indexes.
- Nonfinancial structural subset: source files 155, 156, 157, 158, 159, 160, 169, 179.
- Inactive financial structural subset: sources 162, 163, 164, 168, 173, 176, 177, 181, 184. No active fee rules or referral program. All eleven newly created tables have RLS enabled and all PUBLIC/anon/authenticated table grants revoked. No release or production migration should use these staging-only scripts.
- Original source 179 also contains authorization risk: client-supplied metadata can be cast to an application role and an unclaimed supplier may be matched by supplied email. Its replacement business logic must be reviewed before running onboarding tests. Original admin approval RPC from source 180 was not installed.
- Verified: 71 public tables, 71 with RLS enabled; 332 category rows; 0 auth users, profiles, suppliers, deals, deposits, storage objects, cron jobs, fee-rule rows, active fee/referral settings, and deployed Edge Functions. Existing onboarding RPC names are present but not an E2E verification; admin_approve_supplier is absent.
- Security Advisor: 11 informational RLS/no-policy findings (intentional closed staging tables), 1 extension-in-public warning, 67 anonymous SECURITY DEFINER executable warnings and 74 authenticated SECURITY DEFINER executable warnings. Review each RPC and grant before any app connection, even in staging. No external customer access until reviewed.
- Remaining: inventory/check all missing RPCs/indexes/policies, harden role and supplier claim logic, install authorized nonfinancial onboarding and supplier directory behavior, run isolated synthetic role/registration/admin QA, then review performance. Do not activate live payments, emails, referral credit, production traffic, or real data.

### Staging deviations in processed files 1–154

- 7: skip account repair
- 15: skip account repair
- 51: skip cron
- 54: skip account-specific QA
- 58: skip cron
- 59: skip cron
- 72: omitted payment provider default
- 74: omitted payment provider default
- 94: omit permissive Realtime broadcast policies
- 107: seed three missing legacy catalog IDs from later mapping
- 112: payment write RPCs replaced with fail-closed staging stubs: supplier_confirm_deposit
- 113: payment write RPCs replaced with fail-closed staging stubs: supplier_confirm_deposit
- 118: payment write RPCs replaced with fail-closed staging stubs: confirm_deposit_received, declare_deposit_paid
- 120: payment detail RPCs disabled
- 126: staging URL; external webhook dispatch omitted

### Exact successful structural-only scripts (for review, not for automatic deployment)

```sql
ALTER TABLE public.suppliers ADD COLUMN IF NOT EXISTS slug text;
CREATE TABLE IF NOT EXISTS public.supplier_analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN (
    'view','call','whatsapp','website','navigate','open_project','favorite_attempt','gallery_open','deal_click','share'
  )),
  session_id text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  referrer text,
  page_url text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  meta jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.supplier_analytics_events ENABLE ROW LEVEL SECURITY;
CREATE TABLE IF NOT EXISTS public.search_queries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query text NOT NULL,
  results_count integer NOT NULL DEFAULT 0,
  session_id text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  clicked_result_id text,
  clicked_result_type text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.search_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cities ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.supplier_analytics_events DROP CONSTRAINT IF EXISTS supplier_analytics_events_event_type_check;
ALTER TABLE public.supplier_analytics_events ADD CONSTRAINT supplier_analytics_events_event_type_check
  CHECK (event_type IN (
    'view','call','reveal_phone','whatsapp','website','navigate',
    'open_project','favorite_attempt','gallery_open','deal_click','share'
  ));
alter table public.supplier_analytics_events drop constraint if exists supplier_analytics_events_event_type_check;
alter table public.supplier_analytics_events add constraint supplier_analytics_events_event_type_check
  check (event_type in (
    'view','call','reveal_phone','phone_impression','whatsapp','website','navigate',
    'open_project','favorite_attempt','gallery_open','deal_click','share'
  ));
CREATE TABLE IF NOT EXISTS public.admin_message_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audience text NOT NULL CHECK (audience IN ('supplier','resident','committee','all')),
  title text NOT NULL,
  subject text NOT NULL DEFAULT '',
  body text NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_message_templates ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.suppliers_public_profiles (
  supplier_id          uuid PRIMARY KEY REFERENCES public.suppliers(id) ON DELETE CASCADE,
  user_id              uuid,
  business_name        text        NOT NULL,
  slug                 text        UNIQUE,
  short_description    text,
  description          text,
  logo_url             text,
  website_url          text,
  whatsapp_url         text,
  instagram_url        text,
  facebook_url         text,
  catalog_url          text,
  phone                text,
  categories           text[]      NOT NULL DEFAULT '{}',
  service_areas        text[]      NOT NULL DEFAULT '{}',
  serves_all_country   boolean     NOT NULL DEFAULT false,
  supplier_kind        text,
  offers_services      boolean     NOT NULL DEFAULT false,
  offers_products      boolean     NOT NULL DEFAULT false,
  approval_status      text        NOT NULL,
  is_active            boolean     NOT NULL,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.suppliers_public_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_tokens
  ADD COLUMN IF NOT EXISTS app_profile TEXT NOT NULL DEFAULT 'web';
ALTER TABLE public.device_tokens
  DROP CONSTRAINT IF EXISTS device_tokens_app_profile_check;
ALTER TABLE public.device_tokens
  ADD CONSTRAINT device_tokens_app_profile_check
  CHECK (app_profile IN ('residents', 'suppliers', 'web'));
ALTER TABLE public.suppliers
  ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS admin_notified_at timestamptz;
REVOKE ALL ON TABLE public.supplier_analytics_events FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.search_queries FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.admin_message_templates FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.suppliers_public_profiles FROM PUBLIC, anon, authenticated;
```

```sql
CREATE TABLE IF NOT EXISTS public.platform_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text,
  fee_type text NOT NULL DEFAULT 'participation',
  min_deal_price numeric(12,2) NOT NULL DEFAULT 0,
  max_deal_price numeric(12,2),
  fee_amount numeric(12,2) NOT NULL,
  currency text NOT NULL DEFAULT 'ILS',
  is_active boolean NOT NULL DEFAULT false,
  category_id text REFERENCES public.categories(id) ON DELETE SET NULL,
  offer_type text,
  listing_type text,
  priority integer NOT NULL DEFAULT 100,
  sort_order integer NOT NULL DEFAULT 0,
  conditions jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_fees_fee_amount_nonneg CHECK (fee_amount >= 0),
  CONSTRAINT platform_fees_min_nonneg CHECK (min_deal_price >= 0),
  CONSTRAINT platform_fees_max_gte_min CHECK (
    max_deal_price IS NULL OR max_deal_price >= min_deal_price
  )
);
ALTER TABLE public.deposits
  ADD COLUMN IF NOT EXISTS payment_kind text NOT NULL DEFAULT 'legacy_deposit',
  ADD COLUMN IF NOT EXISTS platform_fee_rule_id uuid REFERENCES public.platform_fees(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS deal_price_snapshot numeric(12,2),
  ADD COLUMN IF NOT EXISTS platform_fee_amount numeric(12,2);
ALTER TABLE public.platform_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_interests
  ADD COLUMN IF NOT EXISTS participation_status text;
ALTER TABLE public.deals
  ADD COLUMN IF NOT EXISTS participation_fee_base_price numeric(12,2),
  ADD COLUMN IF NOT EXISTS participation_fee_rule_id uuid REFERENCES public.platform_fees(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS participation_fee_amount numeric(12,2),
  ADD COLUMN IF NOT EXISTS participation_fee_locked_at timestamptz;
CREATE TABLE IF NOT EXISTS public.platform_fee_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fee_id uuid,
  action text NOT NULL,
  actor_id uuid,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.platform_fee_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposits
  ADD COLUMN IF NOT EXISTS payment_environment text;
ALTER TABLE public.deposits
  DROP CONSTRAINT IF EXISTS deposits_payment_environment_check;
ALTER TABLE public.deposits
  ADD CONSTRAINT deposits_payment_environment_check
  CHECK (payment_environment IS NULL OR payment_environment IN ('test','production'));
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS participation_fee_mode text NOT NULL DEFAULT 'price_based',
  ADD COLUMN IF NOT EXISTS participation_fee_amount numeric;
ALTER TABLE public.categories
  DROP CONSTRAINT IF EXISTS categories_participation_fee_mode_check;
ALTER TABLE public.categories
  ADD CONSTRAINT categories_participation_fee_mode_check
  CHECK (participation_fee_mode IN ('price_based','fixed'));
ALTER TABLE public.categories
  DROP CONSTRAINT IF EXISTS categories_participation_fee_amount_check;
ALTER TABLE public.categories
  ADD CONSTRAINT categories_participation_fee_amount_check
  CHECK (participation_fee_amount IS NULL OR participation_fee_amount >= 0);
ALTER TABLE public.deals
  ADD COLUMN IF NOT EXISTS participation_fee_source text;
ALTER TABLE public.deals
  DROP CONSTRAINT IF EXISTS deals_participation_fee_source_check;
ALTER TABLE public.deals
  ADD CONSTRAINT deals_participation_fee_source_check
  CHECK (participation_fee_source IS NULL OR participation_fee_source IN ('price_band','category_fixed'));
ALTER TABLE public.deposits
  ADD COLUMN IF NOT EXISTS refund_status text,
  ADD COLUMN IF NOT EXISTS refund_reason text,
  ADD COLUMN IF NOT EXISTS refund_error_code text,
  ADD COLUMN IF NOT EXISTS refund_error_description text,
  ADD COLUMN IF NOT EXISTS refund_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_refund_attempt_at timestamptz,
  ADD COLUMN IF NOT EXISTS provider_refund_id text,
  ADD COLUMN IF NOT EXISTS join_email_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS refund_email_sent_at timestamptz;
ALTER TABLE public.deposits
      ADD CONSTRAINT deposits_refund_status_check
      CHECK (refund_status IS NULL OR refund_status = ANY (ARRAY['pending','processing','refunded','failed']));
ALTER TABLE public.system_settings
  ADD COLUMN IF NOT EXISTS participation_fee_mode text NOT NULL DEFAULT 'maintenance';
ALTER TABLE public.system_settings
  DROP CONSTRAINT IF EXISTS system_settings_participation_fee_mode_check;
ALTER TABLE public.system_settings
  ADD CONSTRAINT system_settings_participation_fee_mode_check
  CHECK (participation_fee_mode IN ('enabled','disabled','maintenance'));
CREATE TABLE IF NOT EXISTS public.participation_mode_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  changed_by uuid,
  changed_by_email text,
  previous_mode text,
  new_mode text NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.participation_mode_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers
  ADD COLUMN IF NOT EXISTS terms_version text,
  ADD COLUMN IF NOT EXISTS accepted_terms_version text,
  ADD COLUMN IF NOT EXISTS accepted_terms_at timestamptz,
  ADD COLUMN IF NOT EXISTS accepted_terms_metadata jsonb,
  ADD COLUMN IF NOT EXISTS requires_reacceptance boolean NOT NULL DEFAULT false;
ALTER TABLE public.system_settings
  ADD COLUMN IF NOT EXISTS supplier_referral_program_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS supplier_referral_reward_amount numeric NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS supplier_referral_program_starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS supplier_referral_program_ends_at timestamptz;
ALTER TABLE public.system_settings
  DROP CONSTRAINT IF EXISTS system_settings_referral_reward_amount_check;
ALTER TABLE public.system_settings
  ADD CONSTRAINT system_settings_referral_reward_amount_check
  CHECK (supplier_referral_reward_amount >= 0);
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS referral_code text;
CREATE TABLE IF NOT EXISTS public.supplier_referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  referral_code text NOT NULL,
  invitee_supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  invitee_user_id uuid,
  invitee_email text,
  invitee_phone text,
  status text NOT NULL DEFAULT 'registered'
    CHECK (status IN (
      'invited',
      'registered',
      'onboarding_completed',
      'pending_approval',
      'approved',
      'rejected',
      'reward_granted',
      'cancelled'
    )),
  reward_amount numeric,
  reward_granted_at timestamptz,
  reward_transaction_id uuid,
  reward_notified_at timestamptz,
  duplicate_suspicion boolean NOT NULL DEFAULT false,
  duplicate_reason text,
  fraud_flag boolean NOT NULL DEFAULT false,
  cancelled_reason text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.resident_credit_wallets (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  available_balance numeric NOT NULL DEFAULT 0,
  used_balance numeric NOT NULL DEFAULT 0,
  total_earned numeric NOT NULL DEFAULT 0,
  allow_negative boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT resident_credit_wallets_used_nonneg CHECK (used_balance >= 0),
  CONSTRAINT resident_credit_wallets_earned_nonneg CHECK (total_earned >= 0)
);
CREATE TABLE IF NOT EXISTS public.resident_credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  type text NOT NULL CHECK (type IN (
    'referral_reward',
    'deal_join_payment',
    'admin_adjustment',
    'reversal',
    'expired'
  )),
  source text NOT NULL,
  referral_id uuid REFERENCES public.supplier_referrals(id) ON DELETE SET NULL,
  deal_id uuid,
  deposit_id uuid,
  status text NOT NULL DEFAULT 'posted'
    CHECK (status IN ('posted', 'reversed', 'pending_reserve')),
  description text,
  idempotency_key text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.supplier_referrals
      ADD CONSTRAINT supplier_referrals_reward_tx_fkey
      FOREIGN KEY (reward_transaction_id)
      REFERENCES public.resident_credit_transactions(id)
      ON DELETE SET NULL;
ALTER TABLE public.deposits
  ADD COLUMN IF NOT EXISTS credit_amount numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS card_amount numeric,
  ADD COLUMN IF NOT EXISTS credit_transaction_id uuid;
ALTER TABLE public.deposits
      ADD CONSTRAINT deposits_credit_tx_fkey
      FOREIGN KEY (credit_transaction_id)
      REFERENCES public.resident_credit_transactions(id)
      ON DELETE SET NULL;
ALTER TABLE public.deposits
  DROP CONSTRAINT IF EXISTS deposits_credit_amount_nonneg;
ALTER TABLE public.deposits
  ADD CONSTRAINT deposits_credit_amount_nonneg CHECK (credit_amount >= 0);
CREATE TABLE IF NOT EXISTS public.supplier_referral_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referral_id uuid REFERENCES public.supplier_referrals(id) ON DELETE SET NULL,
  actor_id uuid,
  action text NOT NULL,
  from_status text,
  to_status text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.supplier_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resident_credit_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resident_credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_referral_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals DROP CONSTRAINT IF EXISTS deals_visibility_type_check;
ALTER TABLE public.deals ADD CONSTRAINT deals_visibility_type_check
  CHECK (visibility_type = ANY (ARRAY['public'::text, 'project_only'::text, 'region_only'::text]));
ALTER TABLE public.deals
  ADD COLUMN IF NOT EXISTS participation_fee_override_mode text NOT NULL DEFAULT 'inherit',
  ADD COLUMN IF NOT EXISTS participation_fee_override_amount numeric;
ALTER TABLE public.deals DROP CONSTRAINT IF EXISTS deals_participation_fee_override_mode_check;
ALTER TABLE public.deals ADD CONSTRAINT deals_participation_fee_override_mode_check
  CHECK (participation_fee_override_mode IN ('inherit','enabled','disabled'));
ALTER TABLE public.deals DROP CONSTRAINT IF EXISTS deals_participation_fee_override_amount_check;
ALTER TABLE public.deals ADD CONSTRAINT deals_participation_fee_override_amount_check
  CHECK (participation_fee_override_amount IS NULL OR participation_fee_override_amount >= 0);
REVOKE ALL ON TABLE public.platform_fees FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.platform_fee_audit_log FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.participation_mode_audit_log FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.supplier_referrals FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.resident_credit_wallets FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.resident_credit_transactions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.supplier_referral_audit_log FROM PUBLIC, anon, authenticated;
```
