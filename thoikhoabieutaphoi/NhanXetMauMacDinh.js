// BỘ CÂU NHẬN XÉT MẶC ĐỊNH CHO SỔ ĐẦU BÀI (dùng khi chưa có sheet NHANXET_MAU, sheet trống hoặc mất mạng).
// Được GoiYNhanXet.js tải ngầm khi cần, không làm chậm màn hình đầu.
// Muốn thay đổi câu cho toàn trường: sửa trên sheet NHANXET_MAU (không cần sửa file này).
window.NHAN_XET_MAU_MAC_DINH_SDB = {
 "Toán": {
  "Tốt": [
   "HS nắm chắc kiến thức, tính toán nhanh, chính xác và biết giải thích cách làm. Tiếp tục bồi dưỡng HS có năng khiếu, kèm thêm HS tính còn chậm.",
   "HS vận dụng linh hoạt kiến thức vào giải quyết các bài toán thực tế, trình bày bài giải rõ ràng. Cần khuyến khích HS tìm nhiều cách giải khác nhau.",
   "HS tư duy tốt, biết lập luận, nêu được cách làm; bài làm khoa học, sạch đẹp. Tiếp tục rèn thói quen kiểm tra lại kết quả sau khi làm bài.",
   "HS sử dụng đồ dùng trực quan thành thạo, hiểu bản chất kiến thức, hoàn thành tốt các bài tập. Cần bổ sung bài tập mở rộng cho HS tiếp thu nhanh.",
   "HS tích cực thảo luận nhóm, tự tin trình bày cách giải trước lớp. Duy trì và phát huy, quan tâm thêm HS còn rụt rè khi nêu cách làm.",
   "HS thuộc bảng tính, đặt tính và tính đúng, biết ước lượng, kiểm tra kết quả. Tiếp tục duy trì, tăng dần mức độ vận dụng.",
   "HS biết so sánh, nhận xét, phát hiện quy luật và tự rút ra cách làm. Tiếp tục tạo cơ hội để HS chia sẻ cách nghĩ của mình.",
   "HS nhận biết, đo, vẽ hình chính xác, sử dụng dụng cụ học toán đúng cách. Duy trì, tăng cường bài tập gắn với thực tế.",
   "HS đọc đề cẩn thận, tóm tắt và chọn đúng phép tính, câu lời giải phù hợp. Tiếp tục rèn kĩ năng giải toán nhiều bước.",
   "HS tự học tốt, tự kiểm tra và sửa lỗi trong bài làm. Duy trì và phát huy thói quen tự đánh giá."
  ],
  "Khá": [
   "Đa số HS nắm được kiến thức, tính đúng; một số em còn nhầm lẫn, chưa kiểm tra lại kết quả. Cần rèn thêm kĩ năng tính và thói quen kiểm tra bài.",
   "HS hoàn thành các bài tập cơ bản; kĩ năng vận dụng vào bài toán thực tế của một số em còn hạn chế. Cần tăng cường bài tập gắn với tình huống thực tế.",
   "HS biết cách làm nhưng một số em trình bày bài giải chưa khoa học, câu lời giải chưa phù hợp. Cần hướng dẫn cách trình bày và viết câu lời giải.",
   "HS tích cực sử dụng đồ dùng học tập, hiểu bài; vài em thao tác còn chậm. Cần quan tâm, hỗ trợ thêm các em trong giờ luyện tập.",
   "Đa số HS làm bài đúng, hợp tác nhóm khá tốt; một số em chưa giải thích được cách làm. Cần khuyến khích HS nói lại cách làm của mình.",
   "HS tính đúng các phép tính đơn giản; một số em còn chậm khi tính nhẩm. Cần tổ chức trò chơi luyện tính nhẩm, củng cố bảng tính.",
   "Đa số HS chọn đúng phép tính; một số em còn lúng túng khi bài toán có nhiều bước. Cần hướng dẫn HS phân tích đề theo từng bước.",
   "HS đo, vẽ hình được; vài em thao tác chưa chính xác. Cần hướng dẫn lại cách dùng thước, ê ke, đồng hồ.",
   "HS hiểu cách làm; một số em viết số, đặt tính chưa thẳng cột. Cần nhắc HS trình bày cẩn thận.",
   "HS làm đúng bài cơ bản; khả năng tìm cách giải khác của một số em còn hạn chế. Cần gợi mở để HS suy nghĩ thêm."
  ],
  "TB": [
   "HS nắm kiến thức chưa chắc, nhiều em tính còn sai, chậm. Cần củng cố bảng tính, cách đặt tính và luyện tập thêm.",
   "Nhiều HS chưa hiểu yêu cầu bài toán, còn lúng túng khi giải. Cần hướng dẫn HS đọc kĩ đề, tóm tắt bài toán bằng hình vẽ, sơ đồ.",
   "HS hoàn thành bài ở mức cơ bản; kĩ năng vận dụng còn hạn chế. Cần tăng cường hoạt động thực hành với đồ dùng trực quan.",
   "HS trình bày bài làm chưa khoa học, còn tẩy xoá nhiều, chưa kiểm tra lại kết quả. Cần hướng dẫn cách trình bày và rèn thói quen kiểm tra.",
   "Một bộ phận HS chưa hoàn thành bài tập, chưa nắm được cách làm. Cần chia nhỏ yêu cầu, kèm cặp riêng HS còn chậm.",
   "HS còn nhầm lẫn giữa các phép tính, chưa thuộc bảng tính. Cần ôn luyện bảng tính thường xuyên, phối hợp với gia đình kiểm tra HS.",
   "HS còn nhầm lẫn đơn vị đo, đổi đơn vị chưa đúng. Cần luyện tập thêm với đồ vật, tình huống thực tế.",
   "Nhiều HS đặt tính chưa thẳng cột, quên nhớ khi tính. Cần làm mẫu, hướng dẫn lại cách đặt tính và tính.",
   "HS chọn phép tính chưa đúng, câu lời giải chưa phù hợp. Cần hướng dẫn HS tìm hiểu đề bằng câu hỏi gợi ý.",
   "HS nhận biết hình, đo, vẽ còn lúng túng. Cần tăng cường thực hành với dụng cụ, đồ dùng trực quan."
  ],
  "Yếu": [
   "Nhiều HS chưa nắm được kiến thức, tính toán còn sai nhiều. Cần củng cố lại kiến thức cơ bản và luyện tập thêm ở các tiết sau.",
   "HS chưa hiểu cách làm, chưa hoàn thành bài tập. Cần sử dụng đồ dùng trực quan, hướng dẫn từng bước và kèm cặp HS chưa đạt.",
   "Kĩ năng tính toán của nhiều em còn yếu, chưa thuộc bảng tính. Cần ôn lại bảng tính, kiến thức nền và giao bài tập vừa sức.",
   "Nhiều HS chưa đọc hiểu được yêu cầu bài toán, chưa tự giải được. Cần hướng dẫn HS đọc kĩ đề, tóm tắt và phân tích bài toán.",
   "Đa số HS chưa đạt yêu cầu cần đạt của bài. Cần phụ đạo, giao bài tập vừa sức và theo dõi sự tiến bộ của từng em.",
   "HS chưa tập trung, thao tác với đồ dùng học tập còn lúng túng. Cần ổn định nề nếp, hướng dẫn mẫu chậm, cụ thể cho HS.",
   "HS chưa nhận biết được số, chưa thực hiện được phép tính đơn giản. Cần ôn lại kiến thức nền bằng que tính, đồ dùng trực quan.",
   "HS chưa biết đặt tính, tính sai nhiều. Cần hướng dẫn lại từng bước và cho luyện tập thường xuyên.",
   "HS chưa biết sử dụng dụng cụ đo, vẽ. Cần làm mẫu chậm, kèm cặp từng em khi thực hành.",
   "HS chưa có thói quen kiểm tra bài, mắc lỗi lặp lại nhiều. Cần chỉ rõ lỗi, cho HS tự sửa và theo dõi thường xuyên."
  ]
 },
 "Tiếng Việt": {
  "Tốt": [
   "HS đọc to, rõ ràng, lưu loát, hiểu nội dung bài đọc và trả lời câu hỏi tốt. Tiếp tục rèn đọc diễn cảm, mở rộng vốn từ cho HS.",
   "HS viết đúng chính tả, chữ viết đều, đúng mẫu, trình bày sạch đẹp. Tiếp tục duy trì, nhắc HS cẩn thận khi viết hoa, đặt dấu câu.",
   "HS mạnh dạn nói, kể, chia sẻ ý kiến; diễn đạt thành câu rõ ý. Cần khuyến khích thêm HS còn ngại giao tiếp bằng tiếng Việt.",
   "HS dùng từ, đặt câu đúng và sáng tạo, viết đoạn văn có ý. Tiếp tục phát huy, mở rộng vốn từ qua đọc sách, truyện.",
   "HS hào hứng, hợp tác tốt, hoàn thành tốt các nhiệm vụ đọc, viết, nói và nghe. Duy trì và phát huy, quan tâm HS còn đọc chậm.",
   "HS nghe hiểu tốt, biết nhận xét, bổ sung ý kiến của bạn. Tiếp tục rèn kĩ năng lắng nghe tích cực và phản hồi lịch sự.",
   "HS kể chuyện tự nhiên, sinh động, biết thể hiện cảm xúc. Tiếp tục tạo cơ hội để HS kể trước lớp.",
   "HS nhận biết đúng từ loại, câu, dấu câu và vận dụng tốt khi viết. Duy trì, tăng cường bài tập vận dụng.",
   "HS tìm được ý chính, nêu được cảm nghĩ về nhân vật, chi tiết trong bài đọc. Tiếp tục khuyến khích HS đọc mở rộng.",
   "HS viết câu, đoạn rõ ý, đúng ngữ pháp, biết sửa lỗi bài viết. Duy trì và phát huy thói quen đọc lại bài."
  ],
  "Khá": [
   "Đa số HS đọc đúng, hiểu nội dung bài; một số em đọc còn chậm, ngắt nghỉ chưa đúng. Cần tăng cường luyện đọc cá nhân.",
   "HS viết bài tương đối đúng chính tả; một số em chữ viết chưa đều, còn sai âm, vần. Cần luyện viết và chỉ rõ lỗi cho từng em.",
   "HS trả lời được câu hỏi; một số em diễn đạt chưa trọn ý. Cần rèn kĩ năng nói thành câu, dùng từ chính xác.",
   "HS tham gia nói và nghe khá tích cực; vốn từ của một số em còn hạn chế. Cần mở rộng vốn từ qua tranh ảnh, tình huống gần gũi.",
   "Đa số HS hoàn thành nhiệm vụ đọc, viết; vài em còn rụt rè, ngại phát biểu. Cần động viên, tạo cơ hội cho các em trình bày trước lớp.",
   "HS viết được đoạn văn ngắn; một số bài còn lặp từ, câu chưa liên kết. Cần hướng dẫn HS đọc lại, sửa bài theo gợi ý.",
   "HS kể được nội dung chính; một số em kể chưa tự nhiên, còn nhìn sách. Cần cho HS luyện kể theo tranh, theo nhóm.",
   "HS nhận biết từ, câu khá tốt; một số em dùng dấu câu chưa đúng. Cần luyện thêm bài tập về dấu câu.",
   "HS hiểu bài đọc; một số em chưa nêu được ý kiến riêng. Cần đặt câu hỏi mở để HS bày tỏ suy nghĩ.",
   "HS viết đúng yêu cầu; một số bài viết còn ngắn, ít từ ngữ gợi tả. Cần gợi ý từ ngữ, cho HS đọc bài mẫu."
  ],
  "TB": [
   "Nhiều HS đọc còn chậm, đánh vần, chưa hiểu nội dung bài đọc. Cần tăng cường luyện đọc, giải nghĩa từ khó bằng tranh ảnh, lời giải thích gần gũi.",
   "Chữ viết của nhiều HS chưa đúng mẫu, còn sai chính tả. Cần luyện viết thường xuyên, chỉ rõ lỗi để HS tự sửa.",
   "HS còn rụt rè, ngại nói, diễn đạt câu chưa rõ ý. Cần tạo môi trường giao tiếp tiếng Việt thân thiện, khuyến khích HS nói thành câu.",
   "Vốn từ của HS còn ít, dùng từ, đặt câu chưa chính xác. Cần mở rộng vốn từ qua tình huống thực tế, vật thật.",
   "HS chưa tích cực tham gia hoạt động đọc, viết; nhiều em chưa hoàn thành bài. Cần điều chỉnh nhiệm vụ vừa sức và hỗ trợ cá nhân kịp thời.",
   "HS nghe chưa tập trung, chưa nắm được ý chính khi nghe. Cần rèn kĩ năng nghe qua câu hỏi gợi ý ngắn, rõ.",
   "HS kể chuyện còn rời rạc, chưa đủ ý. Cần hướng dẫn HS kể theo tranh, theo câu hỏi gợi ý.",
   "HS còn nhầm lẫn từ loại, đặt câu chưa đúng. Cần củng cố kiến thức bằng ví dụ gần gũi.",
   "HS viết hoa, đặt dấu câu chưa đúng. Cần nhắc nhở và cho HS tự soát lỗi sau khi viết.",
   "HS chưa tìm được ý chính của bài đọc. Cần hướng dẫn đọc từng đoạn, trả lời câu hỏi ngắn."
  ],
  "Yếu": [
   "Nhiều HS chưa đọc được, còn đánh vần chậm, chưa hiểu nội dung bài. Cần luyện đọc thường xuyên, kèm cặp riêng HS đọc yếu.",
   "HS viết sai chính tả nhiều, chữ viết chưa đúng mẫu, chưa hoàn thành bài. Cần luyện viết âm, vần cơ bản và chỉ rõ lỗi cho từng em.",
   "HS rất ít nói, chưa diễn đạt được thành câu, vốn tiếng Việt còn hạn chế. Cần tăng cường giao tiếp tiếng Việt, dùng tranh ảnh, vật thật hỗ trợ.",
   "HS thiếu chủ động trong các hoạt động đọc, viết, chưa tập trung. Cần ổn định nề nếp, tổ chức hoạt động ngắn, vừa sức.",
   "Đa số HS chưa đạt yêu cầu cần đạt của bài. Cần phụ đạo, phối hợp với gia đình rèn đọc, viết cho HS.",
   "HS chưa nhận biết chắc âm, vần, còn nhầm lẫn khi đọc, viết. Cần ôn lại âm, vần cơ bản bằng thẻ chữ, trò chơi học tập.",
   "HS chưa viết được câu đúng, chưa biết dùng dấu câu. Cần luyện viết câu ngắn theo mẫu.",
   "HS chưa kể được câu chuyện, chưa trả lời được câu hỏi đơn giản. Cần gợi ý bằng tranh, cho HS nhắc lại.",
   "HS đọc sai nhiều tiếng, chưa đọc liền từ. Cần luyện đọc theo nhóm nhỏ, kèm cặp hằng ngày.",
   "HS chưa nghe hiểu được yêu cầu bằng tiếng Việt. Cần nói chậm, rõ, kết hợp cử chỉ, tranh ảnh."
  ]
 },
 "Tiếng Anh": {
  "Tốt": [
   "HS phát âm rõ, đúng, mạnh dạn giao tiếp bằng các mẫu câu đã học. Tiếp tục tạo tình huống giao tiếp để HS luyện nói nhiều hơn.",
   "HS nhớ từ vựng, vận dụng mẫu câu linh hoạt khi thực hành theo cặp, nhóm. Duy trì và phát huy, mở rộng thêm từ vựng gần gũi.",
   "HS nghe hiểu tốt, làm bài nghe chính xác, tham gia hát, trò chơi sôi nổi. Tiếp tục khuyến khích HS tự tin sử dụng tiếng Anh.",
   "HS đọc hiểu và viết đúng từ, câu ngắn theo yêu cầu. Cần bổ sung hoạt động mở rộng cho HS tiếp thu nhanh.",
   "Không khí học tập sôi nổi, HS hứng thú, phản xạ nhanh với câu hỏi của GV. Tiếp tục phát huy, quan tâm HS còn rụt rè.",
   "HS hợp tác tốt khi đóng vai, hỏi đáp, ngữ điệu tự nhiên. Duy trì, tăng cường luyện nói theo tình huống thực tế.",
   "HS ghi nhớ từ vựng nhanh, sử dụng đúng trong tình huống giao tiếp. Tiếp tục mở rộng từ vựng theo chủ đề.",
   "HS đọc to, rõ, đúng ngữ điệu, hiểu nội dung đoạn đọc ngắn. Duy trì, tăng cường đọc theo cặp.",
   "HS mạnh dạn hỏi đáp, tự đặt câu theo mẫu đã học. Tiếp tục khuyến khích HS nói sáng tạo.",
   "HS hợp tác tốt trong trò chơi ngôn ngữ, tuân thủ hướng dẫn bằng tiếng Anh. Duy trì và phát huy."
  ],
  "Khá": [
   "Đa số HS nhớ từ vựng và mẫu câu; một số em phát âm chưa chuẩn. Cần luyện phát âm theo mẫu, sửa lỗi kịp thời.",
   "HS thực hành hỏi đáp khá tốt; vài em còn ngại nói, nói chưa thành câu. Cần động viên, cho HS luyện nói theo cặp nhiều hơn.",
   "HS nghe hiểu được nội dung chính; một số em còn chậm khi nghe chi tiết. Cần cho HS nghe nhắc lại nhiều lần, kèm tranh gợi ý.",
   "HS viết được từ, câu đơn giản; một số em còn sai chính tả từ vựng. Cần luyện viết từ mới và kiểm tra thường xuyên.",
   "HS tham gia trò chơi, bài hát tích cực; khả năng ghi nhớ của vài em chưa bền. Cần ôn tập từ vựng đầu giờ bằng trò chơi.",
   "Đa số HS hoàn thành nhiệm vụ; một số em chưa vận dụng được mẫu câu vào tình huống mới. Cần tạo thêm tình huống thực hành gần gũi.",
   "HS đọc được đoạn ngắn; một số em ngữ điệu chưa tự nhiên. Cần cho HS nghe và đọc nhại theo băng.",
   "HS hiểu yêu cầu bằng tiếng Anh; vài em còn phụ thuộc vào lời dịch. Cần dùng cử chỉ, hình ảnh để HS tự hiểu.",
   "HS dùng mẫu câu đúng; một số em còn nhầm lẫn từ vựng gần nghĩa. Cần ôn luyện từ vựng qua hình ảnh.",
   "HS tham gia hoạt động cặp khá tốt; vài em nói còn nhỏ, chưa rõ. Cần động viên HS nói to, tự tin."
  ],
  "TB": [
   "Nhiều HS chưa nhớ từ vựng, phát âm còn sai. Cần luyện đọc theo mẫu, dùng tranh, thẻ từ giúp HS ghi nhớ.",
   "HS còn rụt rè, ít tham gia hỏi đáp, chưa nói được mẫu câu. Cần tổ chức luyện nói theo cặp với câu ngắn, có gợi ý.",
   "Kĩ năng nghe của nhiều em còn hạn chế, chưa làm được bài nghe. Cần cho nghe nhiều lần, kết hợp hình ảnh hỗ trợ.",
   "HS viết từ, câu còn sai nhiều, chưa hoàn thành bài tập. Cần hướng dẫn viết mẫu, luyện viết từ mới thường xuyên.",
   "HS chưa tập trung, chưa hứng thú với hoạt động học. Cần tăng cường trò chơi, bài hát, hoạt động vận động phù hợp.",
   "HS nắm được một phần từ vựng nhưng chưa vận dụng vào câu. Cần ôn tập, luyện tập mẫu câu theo từng bước.",
   "HS đọc còn chậm, ngắt từ chưa đúng. Cần luyện đọc theo mẫu, đọc đồng thanh rồi đọc cá nhân.",
   "HS chưa hiểu yêu cầu bằng tiếng Anh, còn lúng túng khi làm bài. Cần hướng dẫn kèm hình ảnh, ví dụ mẫu.",
   "HS nhầm lẫn từ vựng, dùng mẫu câu chưa đúng. Cần củng cố bằng trò chơi, thẻ từ.",
   "HS chưa chuẩn bị bài, chưa ôn từ vựng ở nhà. Cần giao nhiệm vụ ôn tập ngắn, kiểm tra đầu giờ."
  ],
  "Yếu": [
   "Đa số HS chưa nhớ từ vựng, chưa nói được mẫu câu đã học. Cần ôn lại từ vựng cơ bản, luyện nói từng câu ngắn.",
   "HS phát âm sai nhiều, chưa nghe hiểu được yêu cầu đơn giản. Cần luyện nghe, nhắc lại theo mẫu và dùng cử chỉ, tranh ảnh hỗ trợ.",
   "HS thụ động, chưa tham gia hoạt động giao tiếp. Cần thiết kế hoạt động ngắn, vừa sức, động viên từng em.",
   "HS chưa viết được từ, câu theo yêu cầu, chưa hoàn thành bài. Cần kèm cặp, giao bài tập phù hợp và kiểm tra thường xuyên.",
   "Nề nếp lớp chưa tốt, HS chưa tập trung nghe GV hướng dẫn. Cần ổn định nề nếp, dùng hiệu lệnh rõ ràng trong giờ học.",
   "Nhiều HS chưa đạt yêu cầu cần đạt của bài. Cần phụ đạo, ôn tập lại từ vựng, mẫu câu ở các tiết sau.",
   "HS chưa đọc được từ, câu đơn giản. Cần luyện đọc từng từ, kết hợp tranh ảnh.",
   "HS chưa hiểu hiệu lệnh, yêu cầu đơn giản bằng tiếng Anh. Cần dùng cử chỉ, làm mẫu và nhắc lại nhiều lần.",
   "HS nhầm lẫn hầu hết từ vựng, mẫu câu đã học. Cần hệ thống lại, ôn tập theo từng chủ đề nhỏ.",
   "HS ngại học, chưa hứng thú với môn học. Cần tổ chức hoạt động vui, nhẹ nhàng để tạo hứng thú."
  ]
 },
 "Tin học": {
  "Tốt": [
   "HS thao tác với máy tính thành thạo, thực hiện đúng các bước theo yêu cầu. Tiếp tục giao nhiệm vụ mở rộng cho HS làm nhanh.",
   "HS nắm chắc kiến thức, thực hành chính xác, biết giúp đỡ bạn. Duy trì và phát huy tinh thần hỗ trợ nhau khi thực hành.",
   "HS sử dụng chuột, bàn phím đúng cách, tư thế ngồi đúng. Tiếp tục rèn thói quen sử dụng máy tính an toàn.",
   "HS sáng tạo khi thực hành, sản phẩm đẹp, đúng yêu cầu. Cần tạo cơ hội để HS chia sẻ, giới thiệu sản phẩm.",
   "HS chấp hành tốt nội quy phòng máy, làm việc nhóm hiệu quả. Tiếp tục duy trì nề nếp, quan tâm HS còn thao tác chậm.",
   "HS hiểu bài, biết vận dụng vào tình huống thực tế, sử dụng thiết bị số an toàn. Duy trì và phát huy.",
   "HS biết tìm kiếm, lựa chọn thông tin phù hợp, sử dụng Internet an toàn. Tiếp tục nhắc HS quy tắc an toàn khi dùng mạng.",
   "HS gõ phím đúng cách, nhanh, chính xác. Duy trì và tăng dần yêu cầu luyện gõ.",
   "HS biết lưu, mở, sắp xếp tệp, thư mục đúng yêu cầu. Tiếp tục rèn thói quen quản lí dữ liệu khoa học.",
   "HS hiểu và tạo được chương trình, sản phẩm đơn giản theo ý tưởng. Cần tạo thêm cơ hội để HS sáng tạo."
  ],
  "Khá": [
   "Đa số HS thực hành đúng; một số em thao tác còn chậm, chưa nhớ các bước. Cần hướng dẫn lại từng bước, cho thực hành thêm.",
   "HS hiểu bài, hoàn thành nhiệm vụ cơ bản; vài em còn lúng túng khi sử dụng bàn phím. Cần luyện gõ phím thường xuyên.",
   "HS chấp hành nội quy phòng máy; một số em chưa tập trung khi thực hành. Cần nhắc nhở, giao nhiệm vụ cụ thể.",
   "HS làm được sản phẩm theo mẫu; khả năng sáng tạo còn hạn chế. Cần khuyến khích HS thay đổi, bổ sung ý tưởng riêng.",
   "Đa số HS nắm được kiến thức; một số em chưa giải thích được thao tác đã làm. Cần cho HS nói lại các bước thực hiện.",
   "HS hợp tác nhóm khá tốt; vài em còn phụ thuộc vào bạn khi thực hành. Cần phân công cho từng em được thao tác.",
   "HS biết lưu, mở tệp; một số em đặt tên, chọn vị trí lưu chưa hợp lí. Cần hướng dẫn cách đặt tên, lưu tệp.",
   "HS gõ phím được; vài em chưa đúng ngón, tốc độ còn chậm. Cần luyện gõ phím thường xuyên.",
   "HS hiểu các bước; một số em còn nhầm thứ tự thao tác. Cần cho HS nhắc lại các bước trước khi làm.",
   "HS tìm được thông tin; khả năng chọn lọc của một số em còn hạn chế. Cần hướng dẫn cách đánh giá thông tin."
  ],
  "TB": [
   "Nhiều HS thao tác còn chậm, chưa thực hiện đúng các bước. Cần làm mẫu chậm, hướng dẫn cá nhân trong giờ thực hành.",
   "HS chưa nhớ các thao tác cơ bản, còn phụ thuộc vào GV. Cần ôn lại thao tác, phát phiếu hướng dẫn từng bước.",
   "Một số HS chưa chấp hành tốt nội quy phòng máy, còn tự ý thao tác. Cần nhắc nhở nội quy và quản lí chặt chẽ hơn.",
   "HS hoàn thành nhiệm vụ ở mức cơ bản, sản phẩm chưa đạt yêu cầu. Cần tăng thời gian thực hành, hỗ trợ kịp thời.",
   "HS sử dụng chuột, bàn phím chưa thành thạo, tư thế ngồi chưa đúng. Cần hướng dẫn lại và nhắc nhở thường xuyên.",
   "HS chưa hiểu rõ kiến thức lí thuyết nên lúng túng khi thực hành. Cần kết hợp giải thích ngắn gọn với làm mẫu.",
   "HS gõ phím chưa đúng cách, còn nhìn bàn phím nhiều. Cần hướng dẫn tư thế, vị trí đặt tay và luyện tập thêm.",
   "HS chưa biết lưu, mở tệp, còn làm mất bài. Cần làm mẫu, hướng dẫn từng bước cụ thể.",
   "HS chưa biết chọn lọc thông tin, chưa nắm quy tắc an toàn trên mạng. Cần nhắc nhở và nêu ví dụ cụ thể.",
   "HS làm theo hướng dẫn nhưng chưa hiểu mục đích thao tác. Cần giải thích ngắn gọn ý nghĩa từng bước."
  ],
  "Yếu": [
   "Đa số HS chưa thực hiện được thao tác theo yêu cầu. Cần ôn lại thao tác cơ bản, kèm cặp từng em khi thực hành.",
   "HS chưa tập trung, tự ý sử dụng máy, chưa chấp hành nội quy. Cần chấn chỉnh nề nếp, quy định rõ việc cần làm.",
   "HS chưa nắm được kiến thức, chưa hoàn thành sản phẩm. Cần củng cố lại ở tiết sau, giao nhiệm vụ vừa sức.",
   "HS sử dụng chuột, bàn phím còn rất lúng túng. Cần tăng cường luyện tập thao tác cơ bản với phần mềm phù hợp.",
   "HS thụ động, phụ thuộc hoàn toàn vào bạn và GV. Cần chia nhỏ nhiệm vụ, động viên HS tự thực hành.",
   "Nhiều HS chưa đạt yêu cầu cần đạt của bài. Cần phụ đạo và theo dõi sự tiến bộ của từng em.",
   "HS chưa khởi động, mở được phần mềm theo yêu cầu. Cần hướng dẫn lại từ thao tác đơn giản nhất.",
   "HS chưa biết gõ phím, chưa nhận biết các phím cơ bản. Cần luyện tập với phần mềm học gõ phím.",
   "HS chưa nắm quy tắc an toàn khi sử dụng máy tính, mạng. Cần nhắc nhở thường xuyên, giám sát khi thực hành.",
   "HS chưa lưu được bài, sản phẩm chưa hoàn thành. Cần kèm cặp và kiểm tra cuối giờ thực hành."
  ]
 },
 "Đạo đức": {
  "Tốt": [
   "HS hiểu được chuẩn mực hành vi, biết liên hệ bản thân và nêu được việc làm phù hợp. Tiếp tục nhắc HS thực hiện hằng ngày.",
   "HS tích cực xử lí tình huống, đóng vai tự nhiên, bày tỏ ý kiến rõ ràng. Duy trì và phát huy, quan tâm HS còn rụt rè.",
   "HS biết đánh giá hành vi đúng, sai của bản thân và bạn bè. Tiếp tục phối hợp với gia đình rèn thói quen tốt cho HS.",
   "HS hứng thú, chia sẻ được những việc làm tốt đã thực hiện. Cần khen ngợi kịp thời để HS duy trì hành vi tích cực.",
   "HS hợp tác tốt khi thảo luận nhóm, đưa ra cách ứng xử phù hợp. Tiếp tục tạo thêm tình huống gần gũi với cuộc sống của HS.",
   "HS thể hiện thái độ đúng, lễ phép, biết quan tâm, giúp đỡ người khác. Duy trì và nhân rộng những việc làm tốt trong lớp.",
   "HS biết bày tỏ thái độ đồng tình với việc làm tốt, không đồng tình với việc làm chưa tốt. Tiếp tục khuyến khích HS nêu ý kiến.",
   "HS biết lập kế hoạch rèn luyện bản thân phù hợp. Cần theo dõi, động viên HS thực hiện.",
   "HS kể được tấm gương tốt, biết học tập và noi theo. Tiếp tục giới thiệu thêm tấm gương gần gũi.",
   "HS tự tin, lễ phép trong giao tiếp, biết nhận lỗi và sửa lỗi. Duy trì và phát huy."
  ],
  "Khá": [
   "Đa số HS hiểu bài, nêu được cách ứng xử; một số em liên hệ bản thân còn chung chung. Cần gợi ý để HS kể việc làm cụ thể.",
   "HS tham gia đóng vai khá tích cực; vài em còn lúng túng khi xử lí tình huống. Cần hướng dẫn, cho HS thảo luận thêm.",
   "HS nhận biết được hành vi đúng, sai; một số em chưa mạnh dạn bày tỏ ý kiến. Cần động viên, tạo cơ hội cho các em chia sẻ.",
   "HS có ý thức học tập; việc thực hiện hành vi trong thực tế của một số em chưa thường xuyên. Cần nhắc nhở, theo dõi hằng ngày.",
   "Đa số HS hoàn thành nhiệm vụ học tập; vài em chưa tập trung khi thảo luận. Cần giao nhiệm vụ cụ thể trong nhóm.",
   "HS biết nêu việc nên làm; khả năng giải thích lí do của một số em còn hạn chế. Cần đặt câu hỏi gợi mở để HS suy nghĩ.",
   "HS bày tỏ được thái độ; lí lẽ của một số em còn chưa rõ. Cần gợi ý để HS giải thích vì sao.",
   "HS biết lập kế hoạch rèn luyện; một số kế hoạch còn chung chung. Cần hướng dẫn HS nêu việc làm cụ thể.",
   "HS kể được tấm gương tốt; vài em chưa liên hệ với bản thân. Cần đặt câu hỏi giúp HS tự liên hệ.",
   "HS có ý thức; một số em chưa mạnh dạn nhận lỗi. Cần tạo môi trường thân thiện để HS tự tin chia sẻ."
  ],
  "TB": [
   "HS nhận biết được một phần chuẩn mực hành vi, liên hệ bản thân còn hạn chế. Cần sử dụng tình huống gần gũi, câu chuyện minh hoạ.",
   "HS còn rụt rè, ít bày tỏ ý kiến, xử lí tình huống chưa phù hợp. Cần hướng dẫn cụ thể, khuyến khích HS chia sẻ.",
   "HS chưa tích cực tham gia đóng vai, thảo luận nhóm. Cần phân vai rõ ràng, động viên từng em.",
   "Một số HS chưa phân biệt rõ hành vi đúng, sai. Cần phân tích ví dụ cụ thể và cho HS thực hành ứng xử.",
   "Nề nếp lớp chưa tốt, một số em chưa tập trung. Cần nhắc nhở và tổ chức hoạt động ngắn, hấp dẫn.",
   "HS hiểu bài ở mức cơ bản nhưng chưa thể hiện bằng việc làm. Cần phối hợp với gia đình theo dõi, nhắc nhở HS.",
   "HS chưa biết bày tỏ thái độ trước hành vi đúng, sai. Cần nêu tình huống cụ thể, gợi ý cách nhận xét.",
   "HS chưa lập được kế hoạch rèn luyện bản thân. Cần hướng dẫn mẫu, cho HS làm theo nhóm.",
   "HS kể tấm gương còn lúng túng, chưa đủ ý. Cần gợi ý bằng câu hỏi, tranh ảnh minh hoạ.",
   "HS hiểu bài nhưng chưa tự giác thực hiện. Cần nhắc nhở thường xuyên, khen ngợi khi HS làm tốt."
  ],
  "Yếu": [
   "Đa số HS chưa nhận biết được hành vi đúng, sai. Cần dùng tranh ảnh, câu chuyện gần gũi để HS hiểu bài.",
   "HS thụ động, chưa tham gia xử lí tình huống. Cần thiết kế tình huống đơn giản, hướng dẫn từng bước.",
   "HS chưa tập trung, mất trật tự trong giờ học. Cần ổn định nề nếp, nhắc nhở thường xuyên.",
   "HS chưa biết liên hệ bản thân, chưa nêu được việc làm phù hợp. Cần gợi ý cụ thể và củng cố lại ở tiết sau.",
   "Nhiều HS chưa đạt yêu cầu cần đạt của bài. Cần phối hợp với gia đình rèn hành vi, thói quen cho HS.",
   "HS chưa có ý thức thực hiện chuẩn mực hành vi đã học. Cần theo dõi, nhắc nhở và khen ngợi kịp thời khi HS tiến bộ.",
   "HS chưa biết nhận lỗi, chưa có ý thức sửa lỗi. Cần gần gũi, nhẹ nhàng hướng dẫn HS.",
   "HS chưa tham gia thảo luận, chưa bày tỏ được ý kiến. Cần động viên, gợi ý từng bước.",
   "HS chưa thực hiện được việc làm phù hợp với chuẩn mực đã học. Cần nêu việc làm cụ thể, theo dõi hằng ngày.",
   "HS chưa có ý thức giữ trật tự, lễ phép trong giờ học. Cần nhắc nhở, phối hợp với GVCN và gia đình."
  ]
 },
 "Tự nhiên và Xã hội": {
  "Tốt": [
   "HS quan sát tranh ảnh, vật thật kĩ, nêu được đặc điểm của sự vật, hiện tượng. Tiếp tục khuyến khích HS quan sát thực tế quanh mình.",
   "HS tích cực thảo luận, trả lời câu hỏi đúng, liên hệ tốt với gia đình, trường học. Duy trì và phát huy, quan tâm HS còn rụt rè.",
   "HS hứng thú khám phá, mạnh dạn đặt câu hỏi, chia sẻ hiểu biết. Tiếp tục tạo cơ hội cho HS trải nghiệm thực tế.",
   "HS hiểu bài, biết vận dụng vào giữ gìn sức khoẻ, bảo vệ môi trường. Cần nhắc HS thực hiện thường xuyên.",
   "HS hợp tác nhóm tốt, trình bày kết quả rõ ràng, tự tin. Tiếp tục rèn kĩ năng trình bày cho HS.",
   "HS biết thu thập thông tin, nhận xét đúng về sự vật, hiện tượng. Duy trì và phát huy khả năng tìm tòi của HS.",
   "HS biết giữ vệ sinh cá nhân, ăn uống, nghỉ ngơi hợp lí như bài học. Tiếp tục nhắc HS thực hiện hằng ngày.",
   "HS phân biệt được các sự vật, hiện tượng, biết phân loại đúng. Duy trì, mở rộng thêm ví dụ thực tế.",
   "HS biết cách phòng tránh nguy hiểm, giữ an toàn cho bản thân. Tiếp tục củng cố bằng tình huống thực tế.",
   "HS yêu quý gia đình, trường lớp, biết chăm sóc cây xanh, con vật. Duy trì và phát huy."
  ],
  "Khá": [
   "Đa số HS quan sát và nêu được đặc điểm chính; một số em nêu còn thiếu ý. Cần hướng dẫn HS quan sát theo câu hỏi gợi ý.",
   "HS tham gia thảo luận khá tích cực; vài em liên hệ thực tế còn hạn chế. Cần gợi ý để HS liên hệ với gia đình, địa phương.",
   "HS hiểu bài; một số em trình bày kết quả chưa mạch lạc. Cần rèn kĩ năng trình bày ngắn gọn, rõ ý.",
   "HS hoàn thành nhiệm vụ học tập; vài em chưa chú ý quan sát. Cần sử dụng thêm tranh ảnh, vật thật hấp dẫn.",
   "HS biết việc nên làm để giữ gìn sức khoẻ, an toàn; việc thực hiện của một số em chưa thường xuyên. Cần nhắc nhở, phối hợp với gia đình.",
   "Đa số HS nắm được kiến thức cơ bản; một số em còn lúng túng khi trả lời câu hỏi. Cần động viên, gợi ý từng bước.",
   "HS phân loại được sự vật; vài em còn nhầm lẫn. Cần cho HS quan sát thêm vật thật, tranh ảnh.",
   "HS biết cách giữ an toàn; một số em chưa nêu được việc làm cụ thể. Cần gợi ý tình huống gần gũi.",
   "HS có ý thức giữ vệ sinh; việc thực hiện của một số em chưa thường xuyên. Cần nhắc nhở, phối hợp với gia đình.",
   "HS trình bày được kết quả quan sát; một số em còn thiếu ý. Cần hướng dẫn quan sát theo trình tự."
  ],
  "TB": [
   "HS quan sát chưa kĩ, nêu đặc điểm sự vật còn thiếu, chưa chính xác. Cần hướng dẫn quan sát có mục đích, theo câu hỏi gợi ý.",
   "HS còn rụt rè, ít tham gia thảo luận, trình bày. Cần tạo không khí thân thiện, động viên HS chia sẻ.",
   "HS nắm kiến thức chưa chắc, liên hệ thực tế còn hạn chế. Cần dùng ví dụ gần gũi với cuộc sống của HS.",
   "Hoạt động nhóm chưa hiệu quả, một số em chưa tham gia. Cần phân công nhiệm vụ rõ ràng cho từng thành viên.",
   "Một số HS chưa tập trung, chưa hoàn thành nhiệm vụ học tập. Cần nhắc nhở, tổ chức hoạt động ngắn, hấp dẫn.",
   "HS hiểu bài ở mức cơ bản, chưa vận dụng vào thực tế. Cần giao nhiệm vụ thực hành tại nhà phù hợp.",
   "HS phân biệt sự vật, hiện tượng còn nhầm lẫn. Cần dùng vật thật, tranh ảnh, so sánh cụ thể.",
   "HS chưa biết cách phòng tránh nguy hiểm thường gặp. Cần nêu tình huống, cho HS thực hành ứng xử.",
   "HS chưa có thói quen giữ vệ sinh cá nhân, trường lớp. Cần nhắc nhở và theo dõi thường xuyên.",
   "HS chưa nêu được mối liên hệ giữa sự vật, hiện tượng. Cần gợi ý bằng câu hỏi ngắn, ví dụ gần gũi."
  ],
  "Yếu": [
   "Đa số HS chưa nêu được đặc điểm của sự vật, hiện tượng. Cần sử dụng vật thật, tranh ảnh và hướng dẫn quan sát từng bước.",
   "HS thụ động, chưa tham gia hoạt động học tập. Cần thiết kế hoạt động đơn giản, vừa sức, động viên từng em.",
   "HS chưa tập trung, nề nếp lớp chưa tốt. Cần ổn định nề nếp, nhắc nhở thường xuyên.",
   "HS chưa nắm được kiến thức, chưa liên hệ được với thực tế. Cần củng cố lại ở tiết sau bằng ví dụ gần gũi.",
   "Nhiều HS chưa đạt yêu cầu cần đạt của bài. Cần phụ đạo, phối hợp với gia đình hướng dẫn thêm.",
   "HS chưa biết trình bày ý kiến, chưa trả lời được câu hỏi đơn giản. Cần gợi ý cụ thể, cho HS nhắc lại.",
   "HS chưa phân biệt được sự vật, hiện tượng đơn giản. Cần quan sát vật thật, hướng dẫn từng bước.",
   "HS chưa có ý thức giữ an toàn, vệ sinh. Cần nhắc nhở thường xuyên, phối hợp với gia đình.",
   "HS chưa quan sát, chưa ghi nhớ được kiến thức. Cần dùng tranh ảnh, cho HS nhắc lại nhiều lần.",
   "HS chưa hoàn thành phiếu học tập, chưa tham gia nhóm. Cần chia nhỏ nhiệm vụ, kèm cặp từng em."
  ]
 },
 "Khoa học": {
  "Tốt": [
   "HS quan sát, làm thí nghiệm đúng cách, rút ra được kết luận. Tiếp tục khuyến khích HS tự tìm tòi, khám phá.",
   "HS hiểu bài, giải thích được hiện tượng đơn giản trong thực tế. Duy trì và phát huy, mở rộng thêm tình huống vận dụng.",
   "HS hợp tác nhóm tốt khi thực hành, ghi chép kết quả khoa học. Tiếp tục rèn kĩ năng trình bày kết quả.",
   "HS mạnh dạn đặt câu hỏi, đưa ra dự đoán và kiểm chứng. Cần tạo thêm cơ hội để HS thực hành, trải nghiệm.",
   "HS biết vận dụng kiến thức vào bảo vệ sức khoẻ, môi trường. Tiếp tục nhắc HS thực hiện thường xuyên.",
   "HS tích cực, tự tin, trình bày rõ ràng, chính xác. Duy trì, quan tâm thêm HS còn rụt rè.",
   "HS biết phân loại, so sánh các vật, chất dựa vào đặc điểm. Tiếp tục mở rộng ví dụ từ đời sống.",
   "HS nêu được vai trò của sự vật, hiện tượng đối với con người, sinh vật. Duy trì, khuyến khích HS liên hệ thực tế.",
   "HS thực hành an toàn, tiết kiệm, giữ vệ sinh dụng cụ. Duy trì và phát huy.",
   "HS biết dùng sơ đồ, bảng để trình bày kết quả học tập. Tiếp tục rèn kĩ năng trình bày khoa học."
  ],
  "Khá": [
   "Đa số HS nắm được kiến thức; một số em giải thích hiện tượng còn lúng túng. Cần đặt câu hỏi gợi mở, cho HS liên hệ thực tế.",
   "HS thực hành thí nghiệm khá tốt; vài em chưa ghi chép kết quả đầy đủ. Cần hướng dẫn cách ghi chép, phiếu học tập rõ ràng.",
   "HS hợp tác nhóm khá tốt; một số em còn phụ thuộc vào bạn. Cần phân công nhiệm vụ cụ thể cho từng em.",
   "HS hiểu bài; khả năng rút ra kết luận của một số em còn hạn chế. Cần hướng dẫn HS so sánh, nhận xét kết quả.",
   "HS biết việc nên làm; vận dụng vào thực tế chưa thường xuyên. Cần nhắc nhở, giao nhiệm vụ thực hành tại nhà.",
   "Đa số HS hoàn thành nhiệm vụ; vài em chưa tập trung khi quan sát. Cần sử dụng thêm hình ảnh, vật thật hấp dẫn.",
   "HS phân loại được; vài em chưa giải thích được tiêu chí phân loại. Cần hỏi gợi mở để HS nêu lí do.",
   "HS nêu được vai trò; liên hệ của một số em còn chung chung. Cần gợi ý ví dụ cụ thể ở gia đình, địa phương.",
   "HS thực hành an toàn; một số em chưa tiết kiệm vật liệu. Cần nhắc nhở trước khi thực hành.",
   "HS biết dùng sơ đồ, bảng; vài em điền chưa đầy đủ. Cần hướng dẫn mẫu cách ghi chép."
  ],
  "TB": [
   "HS nắm kiến thức chưa chắc, chưa giải thích được hiện tượng. Cần dùng ví dụ thực tế, thí nghiệm đơn giản minh hoạ.",
   "HS thực hành còn lúng túng, chưa đúng các bước. Cần làm mẫu, hướng dẫn rõ từng bước thực hành.",
   "Hoạt động nhóm chưa hiệu quả, một số em chưa tham gia. Cần phân công rõ ràng, theo dõi các nhóm.",
   "HS còn rụt rè, ít phát biểu, trình bày chưa rõ ý. Cần động viên, gợi ý để HS mạnh dạn chia sẻ.",
   "HS chưa liên hệ được kiến thức với thực tế. Cần tăng cường tình huống gần gũi với cuộc sống.",
   "Một số HS chưa tập trung, chưa hoàn thành phiếu học tập. Cần nhắc nhở và hỗ trợ cá nhân kịp thời.",
   "HS phân loại còn nhầm lẫn, chưa nêu được đặc điểm. Cần cho HS quan sát, so sánh trực tiếp.",
   "HS chưa nêu được vai trò của sự vật, hiện tượng. Cần dùng ví dụ thực tế, gần gũi.",
   "HS thực hành chưa an toàn, chưa giữ vệ sinh dụng cụ. Cần nhắc nhở, giám sát khi thực hành.",
   "HS chưa biết trình bày kết quả bằng sơ đồ, bảng. Cần làm mẫu, hướng dẫn từng bước."
  ],
  "Yếu": [
   "Đa số HS chưa nắm được kiến thức cơ bản của bài. Cần củng cố lại ở tiết sau bằng hình ảnh, thí nghiệm đơn giản.",
   "HS chưa biết quan sát, chưa thực hành được theo hướng dẫn. Cần làm mẫu chậm, hướng dẫn từng bước.",
   "HS thụ động, chưa tham gia hoạt động nhóm. Cần chia nhỏ nhiệm vụ, động viên từng em.",
   "HS chưa tập trung, nề nếp chưa tốt trong giờ thực hành. Cần ổn định nề nếp, quy định rõ nhiệm vụ.",
   "Nhiều HS chưa đạt yêu cầu của bài, chưa giải thích được hiện tượng đơn giản. Cần phụ đạo, củng cố bằng thí nghiệm, hình ảnh trực quan.",
   "HS chưa trả lời được câu hỏi đơn giản, chưa hiểu hiện tượng. Cần gợi ý cụ thể, giải thích bằng ví dụ gần gũi.",
   "HS chưa nhận biết được đặc điểm cơ bản của sự vật, hiện tượng. Cần dùng vật thật, hình ảnh trực quan.",
   "HS chưa tham gia thực hành, chưa ghi chép kết quả. Cần giao nhiệm vụ cụ thể, kèm cặp từng em.",
   "HS chưa có ý thức an toàn khi thực hành. Cần nhắc nhở thường xuyên, giám sát chặt chẽ.",
   "HS chưa liên hệ được kiến thức với cuộc sống. Cần nêu ví dụ cụ thể, cho HS nhắc lại."
  ]
 },
 "Lịch sử và Địa lí": {
  "Tốt": [
   "HS khai thác tốt tranh ảnh, lược đồ, bản đồ, nêu được nội dung chính. Tiếp tục rèn kĩ năng sử dụng bản đồ cho HS.",
   "HS hiểu bài, kể lại được sự kiện, nhân vật lịch sử ngắn gọn, rõ ràng. Duy trì, khuyến khích HS tìm hiểu thêm.",
   "HS xác định đúng vị trí trên bản đồ, mô tả được đặc điểm tự nhiên. Tiếp tục phát huy, liên hệ thêm với địa phương.",
   "HS tích cực thảo luận, trình bày tự tin, biết liên hệ với quê hương. Duy trì và phát huy tình yêu quê hương, đất nước.",
   "HS biết sưu tầm, chia sẻ thông tin, hình ảnh liên quan đến bài học. Cần tạo cơ hội để HS giới thiệu trước lớp.",
   "HS hợp tác nhóm hiệu quả, rút ra được nhận xét đúng. Tiếp tục rèn kĩ năng tự học, tìm hiểu tư liệu.",
   "HS sắp xếp sự kiện theo trình tự thời gian chính xác. Tiếp tục rèn kĩ năng lập trục thời gian.",
   "HS mô tả được cảnh quan, hoạt động sản xuất của vùng, liên hệ tốt với địa phương. Duy trì và phát huy.",
   "HS biết kể chuyện lịch sử ngắn, hấp dẫn, thể hiện lòng tự hào dân tộc. Tiếp tục khuyến khích HS tìm đọc thêm.",
   "HS biết so sánh, nhận xét đặc điểm giữa các vùng, các thời kì. Tiếp tục mở rộng câu hỏi tư duy."
  ],
  "Khá": [
   "Đa số HS nắm được nội dung chính; một số em kể sự kiện còn thiếu ý. Cần hướng dẫn HS ghi nhớ theo mốc thời gian, sơ đồ.",
   "HS sử dụng bản đồ khá tốt; vài em xác định vị trí còn chậm. Cần cho HS thực hành chỉ bản đồ nhiều hơn.",
   "HS tham gia thảo luận khá tích cực; liên hệ với địa phương còn hạn chế. Cần gợi ý để HS tìm hiểu quê hương mình.",
   "HS hiểu bài; một số em trình bày chưa mạch lạc. Cần rèn cách trình bày ngắn gọn, đúng trọng tâm.",
   "HS hoàn thành nhiệm vụ; vài em chưa tập trung khi khai thác tranh ảnh, tư liệu. Cần đặt câu hỏi gợi ý cụ thể.",
   "Đa số HS ghi nhớ được kiến thức; một số em còn nhầm lẫn tên, địa danh. Cần ôn tập bằng trò chơi, sơ đồ tư duy.",
   "HS sắp xếp được sự kiện; vài em còn nhầm thứ tự. Cần ôn tập bằng trục thời gian.",
   "HS mô tả được đặc điểm vùng; một số em còn thiếu ý. Cần cho HS quan sát thêm tranh ảnh, video.",
   "HS kể được chuyện lịch sử; vài em kể chưa mạch lạc. Cần hướng dẫn HS kể theo dàn ý.",
   "HS so sánh được; khả năng rút ra nhận xét của một số em còn hạn chế. Cần gợi ý bằng bảng so sánh."
  ],
  "TB": [
   "HS nắm kiến thức chưa chắc, còn nhầm lẫn sự kiện, địa danh. Cần hệ thống lại bằng sơ đồ, trục thời gian.",
   "Kĩ năng đọc bản đồ, lược đồ của nhiều em còn hạn chế. Cần hướng dẫn cách đọc chú giải, thực hành chỉ bản đồ.",
   "HS còn rụt rè, ít tham gia thảo luận, trình bày. Cần động viên, tạo cơ hội cho HS chia sẻ.",
   "HS chưa khai thác được tranh ảnh, tư liệu. Cần hướng dẫn quan sát theo câu hỏi gợi ý.",
   "Hoạt động nhóm chưa hiệu quả, một số em chưa tập trung. Cần giao nhiệm vụ rõ ràng, theo dõi các nhóm.",
   "HS hiểu bài ở mức cơ bản, chưa liên hệ được với thực tế. Cần sử dụng ví dụ gần gũi ở địa phương.",
   "HS chưa sắp xếp được sự kiện theo thời gian. Cần hướng dẫn lập trục thời gian đơn giản.",
   "HS mô tả đặc điểm vùng còn sơ sài. Cần hướng dẫn quan sát tranh ảnh theo câu hỏi gợi ý.",
   "HS kể chuyện lịch sử còn lúng túng, chưa đủ ý. Cần gợi ý bằng câu hỏi, tranh minh hoạ.",
   "HS chưa so sánh được các vùng, các thời kì. Cần hướng dẫn mẫu, cho HS làm theo nhóm."
  ],
  "Yếu": [
   "Đa số HS chưa nắm được nội dung chính của bài. Cần củng cố lại bằng tranh ảnh, câu chuyện ngắn gọn.",
   "HS chưa xác định được vị trí trên bản đồ, lược đồ. Cần hướng dẫn từng bước, cho thực hành nhiều lần.",
   "HS thụ động, chưa tham gia hoạt động học tập. Cần chia nhỏ nhiệm vụ, động viên từng em.",
   "HS chưa tập trung, nề nếp lớp chưa tốt. Cần ổn định nề nếp, tổ chức hoạt động hấp dẫn hơn.",
   "Nhiều HS chưa đạt yêu cầu cần đạt của bài. Cần phụ đạo, ôn tập lại ở các tiết sau.",
   "HS chưa kể lại được sự kiện, chưa mô tả được đặc điểm cơ bản. Cần gợi ý bằng câu hỏi ngắn, cho HS nhắc lại.",
   "HS chưa ghi nhớ được sự kiện, nhân vật lịch sử cơ bản. Cần kể chuyện ngắn, cho HS nhắc lại.",
   "HS chưa đọc được bản đồ, chưa nhận biết kí hiệu cơ bản. Cần hướng dẫn cách đọc chú giải từng bước.",
   "HS chưa mô tả được đặc điểm tự nhiên, dân cư đơn giản. Cần dùng hình ảnh, liên hệ quê hương.",
   "HS chưa hoàn thành phiếu học tập, chưa tham gia thảo luận. Cần chia nhỏ nhiệm vụ, kèm cặp từng em."
  ]
 },
 "Công nghệ": {
  "Tốt": [
   "HS thực hành đúng quy trình, sản phẩm đẹp, đạt yêu cầu. Tiếp tục khuyến khích HS sáng tạo, trang trí sản phẩm.",
   "HS sử dụng dụng cụ an toàn, đúng cách, giữ gìn vệ sinh khi thực hành. Duy trì và phát huy.",
   "HS hiểu bài, biết vận dụng vào cuộc sống hằng ngày. Cần tạo cơ hội để HS giới thiệu sản phẩm, ý tưởng.",
   "HS hợp tác nhóm tốt, hoàn thành sản phẩm đúng thời gian. Tiếp tục quan tâm HS còn thao tác chậm.",
   "HS khéo léo, cẩn thận, có ý tưởng sáng tạo. Duy trì, động viên HS chia sẻ kinh nghiệm với bạn.",
   "HS biết nhận xét, đánh giá sản phẩm của mình và của bạn. Tiếp tục rèn kĩ năng tự đánh giá.",
   "HS nhận biết, sử dụng đúng các đồ dùng công nghệ trong gia đình. Tiếp tục nhắc HS sử dụng an toàn, tiết kiệm.",
   "HS đọc hiểu hướng dẫn, lắp ghép mô hình đúng, chắc chắn. Duy trì và phát huy.",
   "HS biết lựa chọn vật liệu phù hợp, tận dụng vật liệu tái chế. Tiếp tục khuyến khích ý tưởng bảo vệ môi trường.",
   "HS trình bày, giới thiệu sản phẩm tự tin, rõ ràng. Duy trì, tạo thêm cơ hội trưng bày sản phẩm."
  ],
  "Khá": [
   "Đa số HS hoàn thành sản phẩm; một số em thực hiện chưa đúng quy trình. Cần hướng dẫn lại các bước, làm mẫu rõ ràng.",
   "HS thực hành khá tốt; vài em sản phẩm chưa cân đối, chưa cẩn thận. Cần nhắc HS kiên trì, tỉ mỉ hơn.",
   "HS sử dụng dụng cụ đúng cách; một số em chưa giữ vệ sinh khi thực hành. Cần nhắc nhở, phân công dọn dẹp.",
   "HS hiểu bài; khả năng sáng tạo của một số em còn hạn chế. Cần gợi ý nhiều mẫu để HS lựa chọn, thay đổi.",
   "HS hợp tác nhóm khá tốt; vài em còn phụ thuộc vào bạn. Cần phân công nhiệm vụ cụ thể cho từng em.",
   "Đa số HS nắm được kiến thức; một số em chưa liên hệ được với thực tế. Cần gợi ý tình huống sử dụng trong gia đình.",
   "HS nhận biết đồ dùng công nghệ; một số em chưa nêu được cách sử dụng an toàn. Cần nêu tình huống cụ thể.",
   "HS lắp ghép được mô hình; vài em lắp chưa chắc chắn. Cần hướng dẫn kiểm tra lại từng bộ phận.",
   "HS chọn được vật liệu; một số em chưa biết tận dụng vật liệu sẵn có. Cần gợi ý vật liệu gần gũi.",
   "HS giới thiệu được sản phẩm; vài em còn ngại trình bày. Cần động viên, tạo cơ hội cho các em."
  ],
  "TB": [
   "HS thực hành chưa đúng quy trình, sản phẩm chưa đạt yêu cầu. Cần làm mẫu chậm, hướng dẫn từng bước.",
   "HS sử dụng dụng cụ còn lúng túng, chưa an toàn. Cần hướng dẫn kĩ cách sử dụng và nhắc nhở an toàn.",
   "Nhiều HS chưa hoàn thành sản phẩm đúng thời gian. Cần chia nhỏ các bước, hỗ trợ cá nhân kịp thời.",
   "HS chưa chuẩn bị đủ vật liệu, dụng cụ thực hành. Cần nhắc chuẩn bị từ tiết trước, phối hợp với gia đình.",
   "Hoạt động nhóm chưa hiệu quả, một số em chưa tham gia. Cần phân công rõ ràng cho từng thành viên.",
   "HS hiểu bài ở mức cơ bản, chưa vận dụng vào thực tế. Cần gợi ý ví dụ gần gũi trong gia đình.",
   "HS chưa nêu được cách sử dụng an toàn đồ dùng công nghệ. Cần hướng dẫn cụ thể, nêu ví dụ thực tế.",
   "HS chưa đọc hiểu hướng dẫn, lắp ghép còn sai. Cần làm mẫu, hướng dẫn từng bước.",
   "HS lựa chọn vật liệu chưa phù hợp. Cần gợi ý, cho HS so sánh các loại vật liệu.",
   "HS chưa trình bày được sản phẩm của mình. Cần gợi ý bằng câu hỏi ngắn, động viên HS."
  ],
  "Yếu": [
   "Đa số HS chưa thực hiện được sản phẩm theo yêu cầu. Cần làm mẫu, hướng dẫn lại và cho thực hành thêm ở tiết sau.",
   "HS chưa biết sử dụng dụng cụ, chưa đảm bảo an toàn. Cần hướng dẫn cụ thể và giám sát chặt chẽ khi thực hành.",
   "HS thiếu vật liệu, dụng cụ, chưa tham gia thực hành. Cần nhắc nhở chuẩn bị và hỗ trợ vật liệu khi cần.",
   "HS chưa tập trung, còn đùa nghịch với dụng cụ khi thực hành. Cần ổn định nề nếp, quy định rõ cách sử dụng dụng cụ.",
   "Nhiều HS chưa đạt yêu cầu cần đạt của bài. Cần kèm cặp và theo dõi sự tiến bộ của từng em.",
   "HS thụ động, phụ thuộc vào bạn và GV. Cần chia nhỏ nhiệm vụ, động viên HS tự làm.",
   "HS chưa nhận biết được đồ dùng công nghệ thông dụng. Cần dùng vật thật, tranh ảnh minh hoạ.",
   "HS chưa lắp ghép được mô hình theo hướng dẫn. Cần làm mẫu chậm, kèm cặp từng em.",
   "HS chưa có ý thức sử dụng vật liệu tiết kiệm, an toàn. Cần nhắc nhở và giám sát khi thực hành.",
   "HS chưa hoàn thành sản phẩm, chưa giữ gìn sản phẩm. Cần hỗ trợ hoàn thiện ở tiết sau."
  ]
 },
 "Giáo dục thể chất": {
  "Tốt": [
   "HS thực hiện động tác đúng, đẹp, đều, đảm bảo an toàn. Tiếp tục duy trì, tăng dần lượng vận động phù hợp.",
   "HS tập luyện tích cực, tập trung, chấp hành tốt hiệu lệnh. Duy trì và phát huy, quan tâm HS còn thực hiện chậm.",
   "HS tham gia trò chơi vận động hào hứng, đúng luật, đoàn kết. Tiếp tục khuyến khích HS tự tập luyện ở nhà.",
   "HS khởi động kĩ, trang phục gọn gàng, giữ trật tự khi tập. Duy trì nề nếp tốt.",
   "HS biết tự tập, sửa sai cho bạn, hợp tác tốt khi tập theo nhóm. Tiếp tục phát huy vai trò của cán sự lớp.",
   "HS có ý thức rèn luyện sức khoẻ, thực hiện tốt yêu cầu của bài tập. Duy trì và phát huy.",
   "HS tập hợp đội hình nhanh, trật tự, đúng kĩ thuật. Duy trì nề nếp tốt.",
   "HS phối hợp động tác nhịp nhàng, khéo léo. Tiếp tục nâng dần độ khó của bài tập.",
   "HS biết vận dụng bài tập vào vui chơi, rèn luyện hằng ngày. Tiếp tục khuyến khích HS tập thể dục buổi sáng.",
   "HS thi đua sôi nổi, có tinh thần đồng đội, biết cổ vũ bạn. Duy trì và phát huy."
  ],
  "Khá": [
   "Đa số HS thực hiện đúng động tác; một số em còn chưa đều, chưa đẹp. Cần làm mẫu, sửa sai cụ thể cho HS.",
   "HS tập luyện khá tích cực; vài em chưa tập trung, còn đùa nghịch. Cần nhắc nhở, đảm bảo an toàn khi tập.",
   "HS tham gia trò chơi nhiệt tình; một số em chưa chấp hành đúng luật chơi. Cần nhắc lại luật chơi rõ ràng.",
   "HS thực hiện được động tác cơ bản; sức bền của một số em còn hạn chế. Cần tăng dần lượng vận động phù hợp.",
   "HS hợp tác nhóm khá tốt; vài em chưa chủ động tập luyện. Cần giao nhiệm vụ cho nhóm trưởng theo dõi.",
   "Đa số HS chấp hành hiệu lệnh; một số em khởi động chưa kĩ. Cần nhắc HS khởi động đầy đủ trước khi tập.",
   "HS tập hợp đội hình được; một số em còn chậm. Cần luyện tập thêm và nhắc nhở kịp thời.",
   "HS phối hợp động tác khá tốt; vài em chưa nhịp nhàng. Cần tập chậm từng phần rồi phối hợp.",
   "HS thi đua nhiệt tình; một số em chưa có tinh thần đồng đội. Cần nhắc nhở về đoàn kết, hợp tác.",
   "HS tập luyện đều đặn; ý thức tự tập ở nhà của một số em chưa cao. Cần giao bài tập vận động phù hợp."
  ],
  "TB": [
   "Nhiều HS thực hiện động tác chưa đúng, chưa đều. Cần làm mẫu chậm, chia nhỏ động tác và sửa sai kịp thời.",
   "HS chưa tập trung, còn mất trật tự trong giờ tập. Cần ổn định đội hình, nhắc nhở thường xuyên.",
   "HS chưa chấp hành tốt hiệu lệnh, luật chơi. Cần hướng dẫn lại và tổ chức tập luyện theo nhóm nhỏ.",
   "Một số HS trang phục chưa phù hợp, khởi động chưa kĩ. Cần nhắc nhở để đảm bảo an toàn khi tập.",
   "HS tham gia tập luyện chưa tích cực, sức bền còn hạn chế. Cần tổ chức trò chơi hấp dẫn để tăng hứng thú.",
   "HS thực hiện được một phần động tác, chưa phối hợp nhịp nhàng. Cần luyện tập thêm từng phần động tác.",
   "HS tập hợp đội hình chậm, chưa đúng vị trí. Cần hướng dẫn lại, tập luyện nhiều lần.",
   "HS phối hợp động tác chưa nhịp nhàng, còn lúng túng. Cần làm mẫu chậm, tập theo nhịp đếm.",
   "HS chưa có tinh thần đồng đội khi thi đua. Cần nhắc nhở, khen ngợi nhóm hợp tác tốt.",
   "HS chưa có thói quen vận động, rèn luyện thân thể. Cần động viên, giao bài tập nhẹ nhàng tại nhà."
  ],
  "Yếu": [
   "Đa số HS chưa thực hiện được động tác theo yêu cầu. Cần làm mẫu, hướng dẫn từng bước và cho tập lại ở tiết sau.",
   "Nề nếp giờ tập chưa tốt, HS mất trật tự, chưa đảm bảo an toàn. Cần chấn chỉnh nề nếp, quy định rõ hiệu lệnh.",
   "HS thụ động, ngại vận động, chưa tham gia tập luyện. Cần động viên, tổ chức trò chơi nhẹ nhàng, vừa sức.",
   "HS chưa chấp hành hiệu lệnh, luật chơi. Cần hướng dẫn lại, theo dõi sát từng nhóm.",
   "Nhiều HS chưa đạt yêu cầu cần đạt của bài. Cần tăng cường luyện tập và theo dõi sự tiến bộ của từng em.",
   "HS chưa chuẩn bị trang phục, chưa khởi động đầy đủ. Cần nhắc nhở và kiểm tra trước khi tập.",
   "HS chưa tập hợp được đội hình theo hiệu lệnh. Cần hướng dẫn lại từng bước, luyện tập nhiều lần.",
   "HS chưa phối hợp được động tác, dễ mất thăng bằng. Cần tập từng động tác đơn lẻ, đảm bảo an toàn.",
   "HS chưa đảm bảo an toàn khi tập luyện, vui chơi. Cần nhắc nhở và giám sát chặt chẽ.",
   "HS chưa có ý thức tập luyện, hay nghỉ tập. Cần tìm hiểu nguyên nhân, phối hợp với gia đình."
  ]
 },
 "Âm nhạc": {
  "Tốt": [
   "HS hát đúng giai điệu, lời ca, thể hiện được tính chất bài hát. Tiếp tục khuyến khích HS biểu diễn trước lớp.",
   "HS hát kết hợp vận động phụ hoạ tự nhiên, hào hứng. Duy trì và phát huy, quan tâm HS còn rụt rè.",
   "HS gõ đệm đúng phách, nhịp, giữ được tốc độ ổn định. Tiếp tục rèn cảm thụ tiết tấu cho HS.",
   "HS đọc nhạc, nghe nhạc tập trung, nêu được cảm nhận về bài hát. Cần tạo cơ hội để HS chia sẻ cảm xúc.",
   "HS biểu diễn tự tin, phối hợp nhóm tốt. Tiếp tục phát huy năng khiếu âm nhạc của HS.",
   "Không khí giờ học vui tươi, HS tích cực tham gia các hoạt động âm nhạc. Duy trì và phát huy.",
   "HS thể hiện được sắc thái bài hát, hát hoà giọng tốt. Tiếp tục cho HS biểu diễn đơn ca, song ca.",
   "HS sử dụng nhạc cụ gõ đúng cách, đệm nhịp nhàng. Duy trì và phát huy.",
   "HS biết nhận xét phần trình bày của bạn, tôn trọng và cổ vũ bạn. Tiếp tục rèn kĩ năng nhận xét.",
   "HS sáng tạo động tác phụ hoạ, biểu diễn có cảm xúc. Tiếp tục khuyến khích sự sáng tạo của HS."
  ],
  "Khá": [
   "Đa số HS hát đúng giai điệu; một số em hát chưa thuộc lời, chưa rõ lời. Cần luyện hát từng câu, nhắc lời ca.",
   "HS gõ đệm khá tốt; vài em gõ chưa đều, chưa đúng phách. Cần hướng dẫn mẫu, cho tập theo nhóm.",
   "HS vận động phụ hoạ khá tự nhiên; một số em còn ngại biểu diễn. Cần động viên, cho HS biểu diễn theo nhóm.",
   "HS nghe nhạc tập trung; cảm nhận về bài hát của một số em còn chung chung. Cần đặt câu hỏi gợi ý cụ thể.",
   "Đa số HS hoàn thành nhiệm vụ; vài em hát còn la, chưa đúng cao độ. Cần hướng dẫn cách lấy hơi, hát nhẹ nhàng.",
   "HS tham gia hoạt động khá tích cực; khả năng đọc nhạc của một số em còn hạn chế. Cần luyện đọc nhạc theo mẫu.",
   "HS hát hoà giọng khá tốt; vài em hát to, chưa đều. Cần hướng dẫn HS lắng nghe để hát hoà giọng.",
   "HS sử dụng nhạc cụ được; một số em gõ chưa đúng cách. Cần làm mẫu, sửa tư thế cầm nhạc cụ.",
   "HS biết nhận xét; nhận xét của một số em còn chung chung. Cần gợi ý tiêu chí nhận xét cụ thể.",
   "HS biểu diễn được; vài em chưa thể hiện cảm xúc. Cần gợi ý nội dung, tính chất bài hát."
  ],
  "TB": [
   "Nhiều HS hát chưa đúng giai điệu, chưa thuộc lời. Cần dạy hát từng câu, cho HS hát nối tiếp, nhắc lại nhiều lần.",
   "HS gõ đệm chưa đúng phách, nhịp. Cần làm mẫu chậm, cho tập gõ đệm theo nhóm nhỏ.",
   "HS còn rụt rè, ngại hát, ngại biểu diễn. Cần tạo không khí vui tươi, động viên HS tham gia.",
   "Một số HS chưa tập trung, còn mất trật tự trong giờ học. Cần nhắc nhở, tổ chức hoạt động hấp dẫn hơn.",
   "HS thực hiện được một phần yêu cầu, vận động phụ hoạ chưa phù hợp. Cần hướng dẫn động tác đơn giản, dễ thực hiện.",
   "HS nghe nhạc chưa tập trung, chưa nêu được cảm nhận. Cần gợi ý bằng câu hỏi ngắn, cho nghe lại nhiều lần.",
   "HS hát chưa hoà giọng, chưa đều. Cần luyện hát theo nhóm nhỏ, theo tay chỉ huy.",
   "HS sử dụng nhạc cụ chưa đúng cách. Cần làm mẫu, hướng dẫn cách cầm và gõ.",
   "HS chưa biết nhận xét phần trình bày của bạn. Cần gợi ý bằng câu hỏi ngắn.",
   "HS chưa thể hiện được tính chất bài hát. Cần giải thích nội dung, cho nghe hát mẫu."
  ],
  "Yếu": [
   "Đa số HS chưa hát được bài hát, chưa thuộc lời. Cần ôn lại ở tiết sau, dạy hát từng câu ngắn.",
   "HS chưa gõ đệm được theo phách, nhịp. Cần làm mẫu chậm và cho luyện tập nhiều lần.",
   "HS thụ động, chưa tham gia hoạt động âm nhạc. Cần động viên, tổ chức hoạt động nhẹ nhàng, vừa sức.",
   "Nề nếp lớp chưa tốt, HS chưa tập trung. Cần ổn định nề nếp, dùng hiệu lệnh rõ ràng.",
   "Nhiều HS chưa đạt yêu cầu cần đạt của bài. Cần ôn luyện và theo dõi sự tiến bộ của từng em.",
   "HS chưa nghe, chưa cảm nhận được tính chất bài hát. Cần cho nghe nhiều lần, kết hợp hình ảnh, vận động.",
   "HS chưa hát theo được giai điệu, hát lệch nhiều. Cần cho nghe nhiều lần, hát theo từng câu ngắn.",
   "HS chưa sử dụng được nhạc cụ gõ. Cần làm mẫu chậm, kèm cặp từng em.",
   "HS chưa tham gia biểu diễn, còn ngại ngùng. Cần động viên, cho HS biểu diễn cùng nhóm.",
   "HS chưa giữ trật tự khi nghe nhạc, biểu diễn. Cần nhắc nhở và quy định rõ nề nếp giờ học."
  ]
 },
 "Mĩ thuật": {
  "Tốt": [
   "HS quan sát tốt, thể hiện được ý tưởng, sản phẩm có bố cục hợp lí, màu sắc hài hoà. Tiếp tục khuyến khích HS sáng tạo.",
   "HS sử dụng màu, chất liệu linh hoạt, sản phẩm đẹp, sáng tạo. Cần tạo cơ hội để HS giới thiệu, chia sẻ sản phẩm.",
   "HS mạnh dạn nhận xét, đánh giá sản phẩm của mình và của bạn. Tiếp tục rèn kĩ năng nhận xét, cảm nhận cái đẹp.",
   "HS hợp tác nhóm tốt, hoàn thành sản phẩm đúng thời gian. Duy trì và phát huy, quan tâm HS còn chậm.",
   "HS hứng thú, cẩn thận, giữ gìn vệ sinh khi thực hành. Duy trì nề nếp tốt.",
   "HS biết vận dụng vào trang trí đồ vật, góc học tập. Tiếp tục khuyến khích HS ứng dụng vào cuộc sống.",
   "HS biết lựa chọn, kết hợp chất liệu khác nhau để tạo sản phẩm độc đáo. Tiếp tục khuyến khích HS thử nghiệm.",
   "HS thể hiện hình ảnh sinh động, có đậm nhạt, có chính phụ. Duy trì và phát huy.",
   "HS trưng bày, giới thiệu sản phẩm tự tin, nêu được ý tưởng. Tiếp tục rèn kĩ năng thuyết trình.",
   "HS biết cảm nhận vẻ đẹp của tác phẩm, đồ vật xung quanh. Tiếp tục cho HS xem thêm tác phẩm."
  ],
  "Khá": [
   "Đa số HS hoàn thành sản phẩm; một số em bố cục chưa cân đối. Cần hướng dẫn cách sắp xếp hình ảnh hợp lí.",
   "HS thực hành khá tốt; vài em phối màu chưa hài hoà. Cần gợi ý cách chọn màu, cho xem thêm sản phẩm mẫu.",
   "HS có ý tưởng; khả năng thể hiện của một số em còn hạn chế. Cần hướng dẫn từng bước, động viên HS mạnh dạn thể hiện.",
   "HS nhận xét được sản phẩm; một số em còn ngại chia sẻ. Cần tạo cơ hội để các em trình bày cảm nhận.",
   "Đa số HS cẩn thận; vài em chưa giữ vệ sinh khi thực hành. Cần nhắc nhở, phân công dọn dẹp sau giờ học.",
   "HS hợp tác nhóm khá tốt; vài em còn phụ thuộc vào bạn. Cần giao nhiệm vụ cụ thể cho từng em.",
   "HS kết hợp được chất liệu; vài em chưa khai thác hết vật liệu. Cần gợi ý thêm cách sử dụng.",
   "HS thể hiện được hình ảnh; một số em chưa có đậm nhạt, chính phụ. Cần hướng dẫn cách sắp xếp, tô màu.",
   "HS giới thiệu được sản phẩm; vài em trình bày chưa rõ ý tưởng. Cần gợi ý bằng câu hỏi.",
   "HS cảm nhận được vẻ đẹp; nêu cảm nhận của một số em còn chung chung. Cần gợi ý từ ngữ miêu tả."
  ],
  "TB": [
   "HS quan sát chưa kĩ, sản phẩm chưa rõ ý tưởng, bố cục chưa hợp lí. Cần hướng dẫn quan sát mẫu và các bước thực hiện.",
   "Nhiều HS chưa hoàn thành sản phẩm mĩ thuật đúng thời gian. Cần gợi ý cách phác hình nhanh, hỗ trợ cá nhân kịp thời.",
   "HS sử dụng màu, chất liệu còn lúng túng. Cần làm mẫu, hướng dẫn cách sử dụng cụ thể.",
   "Một số HS chưa chuẩn bị đủ đồ dùng học tập. Cần nhắc chuẩn bị từ tiết trước, phối hợp với gia đình.",
   "HS còn rụt rè, chưa nhận xét được sản phẩm. Cần gợi ý bằng câu hỏi ngắn, động viên HS chia sẻ.",
   "HS chưa tập trung, chưa giữ vệ sinh lớp học khi thực hành. Cần nhắc nhở và quy định rõ nề nếp.",
   "HS thể hiện hình ảnh chưa rõ, chưa có đậm nhạt. Cần làm mẫu, hướng dẫn cách vẽ hình, tô màu.",
   "HS chưa biết kết hợp chất liệu. Cần giới thiệu sản phẩm mẫu, hướng dẫn cách làm.",
   "HS chưa giới thiệu được sản phẩm của mình. Cần gợi ý bằng câu hỏi ngắn, động viên HS.",
   "HS chưa cảm nhận được vẻ đẹp của tác phẩm. Cần cho HS quan sát, gợi ý từng chi tiết."
  ],
  "Yếu": [
   "Đa số HS chưa thực hiện được sản phẩm theo yêu cầu. Cần hướng dẫn lại từng bước và cho thực hành thêm ở tiết sau.",
   "HS thiếu đồ dùng, chưa tham gia thực hành. Cần nhắc nhở chuẩn bị và hỗ trợ đồ dùng khi cần.",
   "HS thụ động, chưa có ý tưởng thể hiện. Cần gợi ý hình ảnh gần gũi, động viên từng em.",
   "HS chưa tập trung, chưa hứng thú với hoạt động tạo hình. Cần tổ chức hoạt động nhẹ nhàng, gợi ý đề tài gần gũi.",
   "Nhiều HS chưa đạt yêu cầu của bài, sản phẩm chưa thể hiện được nội dung. Cần gợi ý ý tưởng, kèm cặp từng em.",
   "HS chưa biết sử dụng màu, dụng cụ vẽ, nặn. Cần làm mẫu chậm, hướng dẫn cụ thể.",
   "HS chưa vẽ, nặn được hình đơn giản. Cần làm mẫu chậm, hướng dẫn từng bước.",
   "HS chưa biết chọn màu, tô màu còn lem. Cần hướng dẫn cách cầm bút, tô màu.",
   "HS chưa hoàn thành bài vẽ, nặn, chưa giữ gìn sản phẩm cẩn thận. Cần hỗ trợ hoàn thiện ở tiết sau, nhắc HS bảo quản sản phẩm.",
   "HS chưa giữ vệ sinh khi thực hành, làm bẩn bàn ghế, quần áo. Cần nhắc nhở, hướng dẫn cách giữ vệ sinh."
  ]
 },
 "HĐTN": {
  "Tốt": [
   "HS tích cực tham gia hoạt động, mạnh dạn chia sẻ trải nghiệm của bản thân. Tiếp tục tạo cơ hội để HS thể hiện mình.",
   "HS hợp tác nhóm tốt, hoàn thành nhiệm vụ được giao, biết giúp đỡ bạn. Duy trì và phát huy tinh thần đoàn kết.",
   "HS biết liên hệ bản thân, đề xuất được việc làm phù hợp. Cần nhắc HS thực hiện ở gia đình, nhà trường.",
   "Không khí hoạt động sôi nổi, HS hứng thú, tự tin. Tiếp tục phát huy, quan tâm HS còn rụt rè.",
   "HS thể hiện kĩ năng giao tiếp, ứng xử tốt trong tình huống. Duy trì, tăng cường tình huống trải nghiệm thực tế.",
   "HS chấp hành tốt nề nếp, tham gia đầy đủ các hoạt động chung. Duy trì và phát huy.",
   "HS biết tự đánh giá, rút kinh nghiệm sau hoạt động. Tiếp tục rèn thói quen tự nhận xét.",
   "HS tham gia tích cực các hoạt động tập thể, có ý thức xây dựng trường lớp. Duy trì và phát huy.",
   "HS biết quan tâm, chia sẻ, giúp đỡ người thân, bạn bè. Tiếp tục khuyến khích những việc làm tốt.",
   "HS biết tự phục vụ, làm việc nhà phù hợp lứa tuổi. Tiếp tục phối hợp với gia đình động viên HS."
  ],
  "Khá": [
   "Đa số HS tham gia hoạt động tích cực; một số em còn rụt rè khi chia sẻ. Cần động viên, tạo cơ hội cho các em trình bày.",
   "HS tham gia nhóm khá tốt; vài em còn để bạn làm thay. Cần phân vai rõ ràng để em nào cũng được trải nghiệm.",
   "HS biết liên hệ bản thân; việc vận dụng vào thực tế chưa thường xuyên. Cần nhắc nhở, phối hợp với gia đình.",
   "HS hoàn thành nhiệm vụ; một số em xử lí tình huống còn lúng túng. Cần gợi ý, cho HS thực hành đóng vai thêm.",
   "Đa số HS chấp hành nề nếp; vài em chưa tập trung khi tham gia hoạt động. Cần nhắc nhở, giao nhiệm vụ rõ ràng.",
   "HS có ý thức tham gia; khả năng tự đánh giá của một số em còn hạn chế. Cần hướng dẫn HS tự nhận xét bản thân.",
   "HS biết tự đánh giá; vài em nhận xét còn chung chung. Cần hướng dẫn tiêu chí tự đánh giá cụ thể.",
   "HS tham gia hoạt động tập thể; một số em chưa chủ động. Cần giao nhiệm vụ cụ thể cho từng em.",
   "HS biết quan tâm bạn bè; việc làm cụ thể của một số em còn ít. Cần gợi ý việc làm phù hợp.",
   "HS biết tự phục vụ; một số em còn phụ thuộc người lớn. Cần phối hợp với gia đình rèn kĩ năng tự lập."
  ],
  "TB": [
   "HS tham gia hoạt động chưa tích cực, còn rụt rè. Cần tổ chức hoạt động hấp dẫn, động viên từng em.",
   "Hoạt động nhóm chưa hiệu quả, một số em chưa tham gia. Cần phân công rõ ràng và theo dõi các nhóm.",
   "HS chưa biết liên hệ bản thân, đề xuất việc làm còn chung chung. Cần gợi ý bằng tình huống gần gũi.",
   "Nề nếp lớp chưa tốt, một số HS mất trật tự khi tham gia hoạt động. Cần nhắc nhở, quy định rõ nề nếp.",
   "HS xử lí tình huống chưa phù hợp, kĩ năng giao tiếp còn hạn chế. Cần hướng dẫn cụ thể, cho thực hành nhiều lần.",
   "HS hoàn thành nhiệm vụ ở mức cơ bản. Cần tăng cường hoạt động trải nghiệm thực tế, phối hợp với gia đình.",
   "HS chưa biết tự đánh giá sau hoạt động. Cần hướng dẫn mẫu, gợi ý câu hỏi tự nhận xét.",
   "HS tham gia hoạt động tập thể chưa đầy đủ, chưa nhiệt tình. Cần động viên, tổ chức hoạt động hấp dẫn.",
   "HS chưa biết chia sẻ, giúp đỡ bạn. Cần nêu tấm gương, tạo tình huống để HS thực hành.",
   "HS chưa có kĩ năng tự phục vụ. Cần hướng dẫn việc làm cụ thể, theo dõi thường xuyên."
  ],
  "Yếu": [
   "Đa số HS chưa tham gia hoạt động, chưa hoàn thành nhiệm vụ. Cần thiết kế hoạt động đơn giản, vừa sức.",
   "HS thụ động, chưa chia sẻ được trải nghiệm của bản thân. Cần gợi ý cụ thể, động viên từng em.",
   "Nề nếp chưa tốt, HS mất trật tự, chưa tập trung. Cần chấn chỉnh nề nếp, dùng hiệu lệnh rõ ràng.",
   "HS chưa biết hợp tác nhóm, chưa thực hiện được nhiệm vụ. Cần chia nhỏ nhiệm vụ, hướng dẫn từng bước.",
   "Nhiều HS chưa đạt yêu cầu cần đạt của hoạt động. Cần phối hợp với gia đình, theo dõi sự tiến bộ của HS.",
   "HS chưa biết ứng xử phù hợp trong tình huống. Cần nêu ví dụ cụ thể và cho HS thực hành lại.",
   "HS chưa tham gia hoạt động tập thể, còn tách biệt khỏi nhóm. Cần quan tâm, động viên từng em.",
   "HS chưa biết tự phục vụ bản thân. Cần hướng dẫn từng việc nhỏ, phối hợp với gia đình.",
   "HS chưa thể hiện được sự quan tâm, chia sẻ. Cần nêu ví dụ gần gũi, khen ngợi khi HS tiến bộ.",
   "HS chưa nhận ra điểm mạnh, điểm cần cố gắng của bản thân. Cần trò chuyện, gợi ý để HS tự nhận xét."
  ]
 },
 "Chung": {
  "Tốt": [
   "HS học tập tích cực, sôi nổi, hiểu bài và vận dụng tốt vào thực hành. Tiếp tục phát huy, quan tâm thêm một số HS còn rụt rè.",
   "HS chuẩn bị bài chu đáo, hợp tác nhóm hiệu quả, nắm vững kiến thức, kĩ năng. Tiếp tục duy trì nề nếp, khuyến khích HS giúp đỡ bạn.",
   "Giờ học đạt mục tiêu; HS tập trung, mạnh dạn phát biểu, hoàn thành tốt nhiệm vụ học tập. Cần bổ sung bài tập vận dụng cho HS tiếp thu nhanh.",
   "Lớp tự giác, trật tự; HS hợp tác tốt, trình bày kết quả rõ ràng. Tiếp tục rèn kĩ năng tự học và động viên HS còn chậm.",
   "HS hứng thú, chủ động khám phá, vận dụng kiến thức linh hoạt. Duy trì và phát huy.",
   "Không khí học tập sôi nổi, HS tự tin giao tiếp, hoàn thành tốt yêu cầu cần đạt của bài. Tiếp tục phát huy tinh thần học tập của lớp.",
   "HS tự giác, chủ động hoàn thành nhiệm vụ, biết tự đánh giá kết quả học tập. Tiếp tục rèn kĩ năng tự học.",
   "HS mạnh dạn nêu câu hỏi, bày tỏ ý kiến, lắng nghe và tôn trọng bạn. Duy trì và phát huy.",
   "HS biết vận dụng kiến thức vào tình huống thực tế. Tiếp tục bổ sung nhiệm vụ vận dụng phù hợp.",
   "Lớp đoàn kết, hỗ trợ nhau trong học tập, nề nếp tốt. Duy trì và phát huy."
  ],
  "Khá": [
   "Lớp học tập nghiêm túc, đa số HS hiểu bài và hoàn thành nhiệm vụ; một số em chưa mạnh dạn phát biểu. Cần động viên, tạo cơ hội cho các em tham gia.",
   "HS tích cực tham gia hoạt động, nắm được kiến thức cơ bản; kĩ năng vận dụng của một số em còn chậm. Cần hướng dẫn thêm khi thực hành.",
   "Đa số HS tập trung, hợp tác nhóm khá tốt; còn vài em chưa chú ý. Cần nhắc nhở và tổ chức hoạt động hấp dẫn hơn.",
   "Giờ học đạt mục tiêu cơ bản; cách trình bày của một số em chưa cẩn thận. Cần rèn thêm kĩ năng trình bày.",
   "HS có ý thức học tập, nề nếp khá tốt; một số em còn lúng túng khi trình bày ý kiến. Cần tạo thêm cơ hội cho HS chia sẻ.",
   "Lớp hiểu bài, tham gia hoạt động khá sôi nổi; một số em tiếp thu chậm. Cần giao nhiệm vụ phù hợp từng đối tượng.",
   "HS hoàn thành nhiệm vụ; khả năng tự đánh giá của một số em còn hạn chế. Cần hướng dẫn HS tự nhận xét bài làm.",
   "HS lắng nghe tốt; một số em chưa mạnh dạn nêu câu hỏi. Cần khuyến khích HS hỏi khi chưa hiểu.",
   "HS hiểu bài; vận dụng vào thực tế của một số em còn lúng túng. Cần gợi ý tình huống gần gũi.",
   "Lớp có nề nếp khá tốt; vài em còn nói chuyện riêng. Cần nhắc nhở, giao nhiệm vụ cụ thể."
  ],
  "TB": [
   "HS hoàn thành nội dung bài nhưng chưa thật tích cực, nhiều em còn lúng túng khi thực hành. Cần đổi mới hình thức tổ chức, tăng cường thực hành.",
   "HS nắm được một phần kiến thức, kĩ năng vận dụng còn hạn chế. Cần củng cố kiến thức cơ bản, kèm cặp HS chậm.",
   "Nề nếp lớp chưa tốt, một số HS còn mất trật tự, thiếu tập trung. Cần tăng cường quản lí lớp, giao nhiệm vụ cụ thể.",
   "HS chưa chủ động, ít phát biểu; hoạt động nhóm chưa hiệu quả. Cần hướng dẫn rõ nhiệm vụ và phân vai trong nhóm.",
   "Giờ học đạt yêu cầu ở mức cơ bản; nhiều HS chưa hoàn thành bài đúng thời gian. Cần điều chỉnh nhiệm vụ vừa sức, hỗ trợ kịp thời.",
   "Một số HS chưa chuẩn bị bài, đồ dùng học tập. Cần nhắc nhở chuẩn bị bài, phối hợp với gia đình đôn đốc HS.",
   "HS chưa tự giác, còn chờ GV nhắc nhở. Cần giao nhiệm vụ rõ ràng, theo dõi tiến độ từng em.",
   "HS chưa mạnh dạn hỏi khi chưa hiểu bài. Cần tạo không khí thân thiện, khuyến khích HS chia sẻ.",
   "HS chưa vận dụng được kiến thức vào tình huống mới. Cần hướng dẫn mẫu, luyện tập thêm.",
   "Tiến độ hoàn thành nhiệm vụ của HS chưa đồng đều. Cần phân hoá nhiệm vụ theo từng nhóm đối tượng."
  ],
  "Yếu": [
   "Giờ học chưa đạt mục tiêu; nhiều HS chưa nắm được kiến thức, chưa hoàn thành nhiệm vụ. Cần củng cố lại ở tiết sau và điều chỉnh cách tổ chức.",
   "Nề nếp lớp chưa tốt, HS mất trật tự, thiếu tập trung. Cần chấn chỉnh nề nếp, tổ chức hoạt động ngắn, hấp dẫn.",
   "HS thụ động, rất ít phát biểu; hoạt động nhóm chưa hiệu quả. Cần thiết kế lại hoạt động, giao nhiệm vụ rõ ràng, vừa sức.",
   "Đa số HS chưa đạt yêu cầu cần đạt của bài. Cần phụ đạo HS chưa đạt và phối hợp với gia đình kèm cặp thêm.",
   "Nhiều HS còn nhầm lẫn kiến thức, kĩ năng thực hành chưa đạt. Cần dành thêm thời gian luyện tập ở các tiết sau.",
   "Nhiều HS chưa chuẩn bị sách vở, đồ dùng; khả năng tiếp thu còn hạn chế. Cần nhắc nhở thường xuyên, theo dõi sự tiến bộ của từng em.",
   "HS chưa hiểu yêu cầu nhiệm vụ, chưa biết bắt đầu từ đâu. Cần hướng dẫn cụ thể, làm mẫu từng bước.",
   "HS chưa tự giác học tập, thường xuyên mất tập trung. Cần nhắc nhở, phối hợp với GVCN và gia đình.",
   "HS chưa hoàn thành bài, chưa nắm kiến thức nền. Cần ôn tập, củng cố kiến thức cơ bản.",
   "Lớp chưa có ý thức hợp tác, giúp đỡ nhau. Cần tổ chức hoạt động nhóm nhỏ, phân công rõ ràng."
  ]
 }
};
