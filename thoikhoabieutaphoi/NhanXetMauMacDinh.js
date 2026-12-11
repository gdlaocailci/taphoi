// BỘ CÂU NHẬN XÉT MẶC ĐỊNH CHO SỔ ĐẦU BÀI (dùng khi chưa có sheet NHANXET_MAU, sheet trống hoặc mất mạng).
// Được GoiYNhanXet.js tải ngầm khi cần, không làm chậm màn hình đầu.
// Muốn thay đổi câu cho toàn trường: sửa trên sheet NHANXET_MAU (không cần sửa file này).
window.NHAN_XET_MAU_MAC_DINH_SDB = {
 "Toán": {
  "Tốt": [
   "HS tính nhanh, chính xác, biết giải thích cách làm. Tiết học đạt kết quả tốt.",
   "HS vận dụng tốt kiến thức vào bài toán thực tế. Tiết học đạt mục tiêu.",
   "HS trình bày bài khoa học, sạch đẹp, lập luận chặt chẽ. Tiết học đạt kết quả tốt.",
   "HS dùng đồ dùng trực quan thành thạo, hiểu bản chất kiến thức. Giờ học hiệu quả.",
   "HS tự tin trình bày cách giải, hợp tác nhóm tốt. Giờ học hiệu quả, HS hứng thú.",
   "HS thuộc bảng tính, đặt tính và tính đúng. Không khí lớp học sôi nổi, hiệu quả.",
   "HS biết so sánh, phát hiện quy luật, tự rút ra cách làm. Giờ học hiệu quả.",
   "HS đo, vẽ hình chính xác, dùng dụng cụ học toán đúng cách. Giờ học hiệu quả.",
   "HS tóm tắt đề tốt, chọn đúng phép tính và câu lời giải. Giờ học hiệu quả.",
   "HS tự kiểm tra, tự sửa lỗi trong bài làm. Tiết học đạt kết quả tốt."
  ],
  "Khá": [
   "HS tính đúng; vài em còn nhầm lẫn, chưa kiểm tra lại. Kết quả đạt khá.",
   "HS làm được bài cơ bản; vận dụng thực tế còn hạn chế. Lớp học tập nghiêm túc.",
   "HS biết cách làm; vài em trình bày chưa khoa học. Kết quả chung đạt mức khá.",
   "HS hiểu bài; vài em thao tác đồ dùng còn chậm. Giờ học đạt mục tiêu cơ bản.",
   "HS làm bài đúng; vài em chưa giải thích được cách làm. Kết quả đạt khá.",
   "HS tính đúng phép tính đơn giản; tính nhẩm còn chậm. Lớp học tập nghiêm túc.",
   "HS chọn đúng phép tính; vài em lúng túng với bài nhiều bước. Kết quả đạt khá.",
   "HS đo, vẽ được hình; vài em thao tác chưa chính xác. Kết quả đạt khá.",
   "HS hiểu bài; vài em đặt tính chưa thẳng cột. Kết quả chung đạt mức khá.",
   "HS làm đúng bài cơ bản; ít tìm cách giải khác. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS nắm kiến thức chưa chắc, tính còn sai, chậm. Hiệu quả giờ học chưa cao.",
   "HS chưa hiểu yêu cầu bài toán, lúng túng khi giải. Không khí lớp còn trầm.",
   "HS hoàn thành bài ở mức cơ bản, vận dụng còn hạn chế. Hiệu quả giờ học chưa cao.",
   "HS trình bày chưa khoa học, còn tẩy xoá nhiều. Kết quả học tập chưa đồng đều.",
   "Một số HS chưa hoàn thành bài, chưa nắm cách làm. Giờ học đạt yêu cầu tối thiểu.",
   "HS nhầm lẫn các phép tính, chưa thuộc bảng tính. Mục tiêu bài học mới đạt một phần.",
   "HS còn nhầm lẫn đơn vị đo, đổi đơn vị chưa đúng. Hiệu quả chưa cao.",
   "HS đặt tính chưa thẳng cột, quên nhớ khi tính. Hiệu quả giờ học chưa cao.",
   "HS chọn phép tính, viết câu lời giải chưa phù hợp. Không khí lớp còn trầm.",
   "HS nhận biết, đo, vẽ hình còn lúng túng. Kết quả học tập chưa đồng đều."
  ],
  "Yếu": [
   "HS chưa nắm kiến thức, tính toán sai nhiều. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa hiểu cách làm, chưa hoàn thành bài. Giờ học chưa đạt yêu cầu đề ra.",
   "HS tính toán còn yếu, chưa thuộc bảng tính. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa đọc hiểu đề, chưa tự giải được bài toán. Mục tiêu bài học chưa đạt.",
   "Đa số HS chưa đạt yêu cầu về tính toán, giải toán. Kết quả học tập còn thấp.",
   "HS chưa tập trung, thao tác đồ dùng còn lúng túng. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa nhận biết số, chưa làm được phép tính đơn giản. Kết quả còn thấp.",
   "HS chưa biết đặt tính, kết quả sai nhiều. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa biết sử dụng dụng cụ đo, vẽ. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa có thói quen soát bài, lặp lại lỗi cũ. Hiệu quả giờ học thấp."
  ]
 },
 "Tiếng Việt": {
  "Tốt": [
   "HS đọc to, rõ, lưu loát, hiểu nội dung bài. Tiết học đạt kết quả tốt.",
   "HS viết đúng chính tả, chữ đều, đúng mẫu, sạch đẹp. Tiết học đạt mục tiêu.",
   "HS mạnh dạn nói, kể, diễn đạt thành câu rõ ý. Tiết học đạt kết quả tốt.",
   "HS dùng từ, đặt câu đúng và sáng tạo. Giờ học sôi nổi, đạt mục tiêu.",
   "HS hào hứng, hoàn thành tốt nhiệm vụ đọc, viết, nói và nghe. Giờ học hiệu quả.",
   "HS nghe hiểu tốt, biết nhận xét, bổ sung ý kiến bạn. Giờ học hiệu quả.",
   "HS kể chuyện tự nhiên, sinh động, có cảm xúc. Tiết học đạt kết quả tốt.",
   "HS dùng đúng dấu câu, từ loại khi viết. Giờ học sôi nổi, đạt mục tiêu.",
   "HS tìm được ý chính, nêu cảm nghĩ về nhân vật. Tiết học đạt mục tiêu.",
   "HS viết đoạn văn rõ ý, đúng ngữ pháp, biết tự sửa lỗi. Giờ học hiệu quả."
  ],
  "Khá": [
   "HS đọc đúng, hiểu bài; vài em đọc chậm, ngắt nghỉ chưa đúng. Kết quả đạt khá.",
   "HS viết tương đối đúng chính tả; vài em chữ chưa đều. Lớp học tập nghiêm túc.",
   "HS trả lời được câu hỏi; vài em diễn đạt chưa trọn ý. Kết quả chung đạt mức khá.",
   "HS nói và nghe tích cực; vốn từ còn hạn chế. Giờ học đạt mục tiêu cơ bản.",
   "HS hoàn thành nhiệm vụ đọc, viết; vài em còn rụt rè. Kết quả đạt khá.",
   "HS viết được đoạn ngắn; còn lặp từ, câu chưa liên kết. Kết quả đạt khá.",
   "HS kể được nội dung chính; vài em kể chưa tự nhiên. Kết quả đạt khá.",
   "HS nhận biết từ, câu khá tốt; đôi chỗ dùng dấu câu chưa đúng. Kết quả đạt khá.",
   "HS hiểu bài đọc; vài em chưa nêu được ý kiến riêng. Kết quả đạt khá.",
   "HS viết đúng yêu cầu; bài còn ngắn, ít từ gợi tả. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS đọc còn chậm, đánh vần, chưa hiểu nội dung bài. Không khí lớp còn trầm.",
   "Chữ viết chưa đúng mẫu, còn sai chính tả. Kết quả học tập chưa đồng đều.",
   "HS rụt rè, ngại nói, diễn đạt chưa rõ ý. Hiệu quả giờ học chưa cao.",
   "Vốn từ của HS còn ít, đặt câu chưa chính xác. Kết quả học tập chưa đồng đều.",
   "HS chưa tích cực đọc, viết; nhiều em chưa hoàn thành bài. Giờ học đạt yêu cầu tối thiểu.",
   "HS nghe chưa tập trung, chưa nắm được ý chính. Mục tiêu bài học mới đạt một phần.",
   "HS kể chuyện còn rời rạc, chưa đủ ý. Tiết học đạt yêu cầu ở mức trung bình.",
   "HS còn nhầm lẫn từ loại, đặt câu chưa đúng. Hiệu quả giờ học chưa cao.",
   "HS viết hoa, đặt dấu câu chưa đúng. Mục tiêu bài học mới đạt một phần.",
   "HS chưa tìm được ý chính của bài đọc. Kết quả học tập chưa đồng đều."
  ],
  "Yếu": [
   "HS chưa đọc được, đánh vần chậm, chưa hiểu bài. Tiết học chưa đạt mục tiêu.",
   "HS viết sai chính tả nhiều, chữ chưa đúng mẫu. Tiết học chưa đạt mục tiêu.",
   "HS ít nói, chưa diễn đạt thành câu. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa tập trung, thiếu chủ động khi đọc, viết. Mục tiêu bài học chưa đạt.",
   "Đa số HS chưa đạt yêu cầu về đọc, viết. Kết quả học tập còn thấp.",
   "HS chưa nhận biết chắc âm, vần, còn nhầm lẫn. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa viết được câu đúng, chưa biết dùng dấu câu. Hiệu quả giờ học thấp.",
   "HS chưa kể được chuyện, chưa trả lời câu hỏi đơn giản. Kết quả còn thấp.",
   "HS đọc sai nhiều tiếng, chưa đọc liền từ. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa nghe hiểu yêu cầu bằng tiếng Việt. Tiết học chưa đạt mục tiêu."
  ]
 },
 "Tiếng Anh": {
  "Tốt": [
   "HS phát âm rõ, đúng, mạnh dạn giao tiếp bằng mẫu câu đã học. Giờ học hiệu quả.",
   "HS nhớ từ vựng, vận dụng mẫu câu linh hoạt khi thực hành. Tiết học đạt mục tiêu.",
   "HS nghe hiểu tốt, làm bài nghe chính xác. Giờ học sôi nổi, đạt mục tiêu.",
   "HS đọc hiểu, viết đúng từ và câu ngắn theo yêu cầu. Giờ học sôi nổi, đạt mục tiêu.",
   "HS hứng thú, phản xạ nhanh với câu hỏi của GV. Không khí lớp học sôi nổi, hiệu quả.",
   "HS đóng vai, hỏi đáp tự nhiên, ngữ điệu tốt. Không khí lớp học sôi nổi, hiệu quả.",
   "HS ghi nhớ từ vựng nhanh, dùng đúng trong giao tiếp. Tiết học đạt mục tiêu.",
   "HS đọc to, rõ, đúng ngữ điệu, hiểu đoạn đọc ngắn. Tiết học đạt mục tiêu.",
   "HS mạnh dạn hỏi đáp, tự đặt câu theo mẫu. Tiết học đạt kết quả tốt.",
   "HS chơi trò chơi ngôn ngữ tích cực, làm theo hướng dẫn bằng tiếng Anh. Giờ học hiệu quả."
  ],
  "Khá": [
   "HS nhớ từ vựng, mẫu câu; vài em phát âm chưa chuẩn. Kết quả đạt khá.",
   "HS hỏi đáp khá tốt; vài em còn ngại nói, nói chưa thành câu. Lớp học tập nghiêm túc.",
   "HS nghe hiểu ý chính; vài em còn chậm khi nghe chi tiết. Kết quả chung đạt mức khá.",
   "HS viết được từ, câu đơn giản; còn sai chính tả từ vựng. Kết quả đạt khá.",
   "HS tham gia trò chơi, bài hát tích cực; ghi nhớ chưa bền. Kết quả đạt khá.",
   "HS hoàn thành nhiệm vụ; vài em chưa vận dụng mẫu câu vào tình huống mới. Kết quả đạt khá.",
   "HS đọc được đoạn ngắn; ngữ điệu chưa tự nhiên. Tiết học diễn ra nghiêm túc, đạt yêu cầu.",
   "HS hiểu yêu cầu; vài em còn phụ thuộc lời dịch. Lớp học tập nghiêm túc.",
   "HS dùng mẫu câu đúng; còn nhầm từ vựng gần nghĩa. Lớp học tập nghiêm túc.",
   "HS hoạt động cặp khá tốt; vài em nói nhỏ, chưa rõ. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS chưa nhớ từ vựng, phát âm còn sai. Kết quả học tập chưa đồng đều.",
   "HS rụt rè, ít hỏi đáp, chưa nói được mẫu câu. Không khí lớp còn trầm.",
   "Kĩ năng nghe còn hạn chế, chưa làm được bài nghe. Hiệu quả giờ học chưa cao.",
   "HS viết từ, câu còn sai nhiều, chưa hoàn thành bài. Kết quả học tập chưa đồng đều.",
   "HS chưa tập trung, chưa hứng thú học. Mục tiêu bài học mới đạt một phần.",
   "HS nhớ một phần từ vựng nhưng chưa vận dụng vào câu. Hiệu quả chưa cao.",
   "HS đọc còn chậm, ngắt từ chưa đúng. Tiết học đạt yêu cầu ở mức trung bình.",
   "HS chưa hiểu yêu cầu bằng tiếng Anh, lúng túng khi làm bài. Hiệu quả chưa cao.",
   "HS nhầm lẫn từ vựng, dùng mẫu câu chưa đúng. Hiệu quả giờ học chưa cao.",
   "HS chưa ôn từ vựng ở nhà, chưa chuẩn bị bài. Không khí lớp còn trầm."
  ],
  "Yếu": [
   "HS chưa nhớ từ vựng, chưa nói được mẫu câu đã học. Kết quả còn thấp.",
   "HS phát âm sai nhiều, chưa nghe hiểu yêu cầu đơn giản. Hiệu quả giờ học thấp.",
   "HS thụ động, chưa tham gia hoạt động giao tiếp. Tiết học chưa đạt mục tiêu.",
   "HS chưa viết được từ, câu theo yêu cầu. Mục tiêu bài học chưa đạt.",
   "HS chưa tập trung nghe GV hướng dẫn, nề nếp chưa tốt. Kết quả học tập còn thấp.",
   "Nhiều HS chưa nghe, nói được từ vựng, mẫu câu của bài. Kết quả còn thấp.",
   "HS chưa đọc được từ, câu đơn giản. Phần lớn HS chưa đạt yêu cầu bài học.",
   "HS chưa hiểu hiệu lệnh đơn giản bằng tiếng Anh. Tiết học chưa đạt mục tiêu.",
   "HS nhầm lẫn hầu hết từ vựng đã học. Giờ học chưa đạt yêu cầu đề ra.",
   "HS ngại học, chưa hứng thú với môn học. Giờ học chưa đạt yêu cầu đề ra."
  ]
 },
 "Tin học": {
  "Tốt": [
   "HS thao tác máy tính thành thạo, đúng các bước theo yêu cầu. Giờ học hiệu quả.",
   "HS thực hành chính xác, biết giúp đỡ bạn. Giờ học sôi nổi, đạt mục tiêu.",
   "HS dùng chuột, bàn phím đúng cách, ngồi đúng tư thế. Tiết học đạt kết quả tốt.",
   "HS sáng tạo khi thực hành, sản phẩm đẹp, đúng yêu cầu. Giờ học sôi nổi, đạt mục tiêu.",
   "HS chấp hành tốt nội quy phòng máy, làm việc nhóm hiệu quả. Tiết học đạt mục tiêu.",
   "HS vận dụng bài học vào thực tế, dùng thiết bị số an toàn. Giờ học hiệu quả.",
   "HS tìm kiếm, chọn lọc thông tin phù hợp, dùng Internet an toàn. Giờ học hiệu quả.",
   "HS gõ phím đúng ngón, nhanh, chính xác. Tiết học diễn ra nhẹ nhàng, hiệu quả, đạt mục tiêu.",
   "HS lưu, mở, sắp xếp tệp, thư mục đúng yêu cầu. Tiết học đạt mục tiêu.",
   "HS tạo được chương trình, sản phẩm đơn giản theo ý tưởng. Giờ học hiệu quả."
  ],
  "Khá": [
   "HS thực hành đúng; vài em thao tác chậm, chưa nhớ các bước. Kết quả đạt khá.",
   "HS hoàn thành nhiệm vụ cơ bản; vài em dùng bàn phím còn lúng túng. Kết quả đạt khá.",
   "HS chấp hành nội quy; vài em chưa tập trung khi thực hành. Kết quả chung đạt mức khá.",
   "HS làm được sản phẩm theo mẫu; sáng tạo còn hạn chế. Giờ học đạt mục tiêu cơ bản.",
   "HS nắm được kiến thức; vài em chưa giải thích được thao tác. Kết quả đạt khá.",
   "HS hợp tác nhóm khá tốt; vài em còn để bạn làm thay. Kết quả đạt khá.",
   "HS biết lưu, mở tệp; đặt tên, chọn nơi lưu chưa hợp lí. Kết quả đạt khá.",
   "HS gõ phím được; vài em chưa đúng ngón, tốc độ chậm. Kết quả đạt khá.",
   "HS hiểu các bước; vài em còn nhầm thứ tự thao tác. Kết quả đạt khá.",
   "HS tìm được thông tin; khả năng chọn lọc còn hạn chế. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS thao tác còn chậm, chưa đúng các bước. Kết quả học tập chưa đồng đều.",
   "HS chưa nhớ thao tác cơ bản, còn phụ thuộc GV. Không khí lớp còn trầm.",
   "Vài HS chưa chấp hành nội quy phòng máy, tự ý thao tác. Hiệu quả giờ học chưa cao.",
   "HS hoàn thành ở mức cơ bản, sản phẩm chưa đạt yêu cầu. Hiệu quả chưa cao.",
   "HS dùng chuột, bàn phím chưa thành thạo, ngồi chưa đúng tư thế. Hiệu quả chưa cao.",
   "HS chưa hiểu kiến thức, còn lúng túng khi thực hành. Mục tiêu bài học mới đạt một phần.",
   "HS gõ phím chưa đúng cách, còn nhìn bàn phím nhiều. Không khí lớp còn trầm.",
   "HS chưa biết lưu, mở tệp, còn làm mất bài. Hiệu quả giờ học chưa cao.",
   "HS chưa biết chọn lọc thông tin, chưa nắm quy tắc an toàn trên mạng. Hiệu quả chưa cao.",
   "HS làm theo hướng dẫn nhưng chưa hiểu mục đích thao tác. Không khí lớp còn trầm."
  ],
  "Yếu": [
   "HS chưa thực hiện được thao tác theo yêu cầu. Tiết học chưa đạt mục tiêu.",
   "HS chưa tập trung, tự ý dùng máy, chưa chấp hành nội quy. Hiệu quả giờ học thấp.",
   "HS chưa nắm kiến thức, chưa hoàn thành sản phẩm. Tiết học chưa đạt mục tiêu.",
   "HS dùng chuột, bàn phím còn rất lúng túng. Giờ học chưa đạt yêu cầu đề ra.",
   "HS thụ động, phụ thuộc hoàn toàn vào bạn. Giờ học chưa đạt yêu cầu đề ra.",
   "Nhiều HS chưa thực hiện được thao tác trên máy tính. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa mở được phần mềm theo yêu cầu. Tiết học chưa đạt mục tiêu.",
   "HS chưa biết gõ phím, chưa nhận biết phím cơ bản. Hiệu quả giờ học thấp.",
   "HS chưa nắm quy tắc an toàn khi dùng máy tính, mạng. Kết quả còn thấp.",
   "HS chưa lưu được bài, sản phẩm chưa hoàn thành. Tiết học chưa đạt mục tiêu."
  ]
 },
 "Đạo đức": {
  "Tốt": [
   "HS hiểu chuẩn mực hành vi, biết liên hệ bản thân. Tiết học đạt mục tiêu.",
   "HS xử lí tình huống tích cực, đóng vai tự nhiên. Tiết học đạt mục tiêu.",
   "HS biết đánh giá hành vi đúng, sai của mình và bạn. Tiết học đạt kết quả tốt.",
   "HS hứng thú, chia sẻ được việc làm tốt đã thực hiện. Giờ học sôi nổi, đạt mục tiêu.",
   "HS thảo luận tốt, đưa ra cách ứng xử phù hợp. Giờ học hiệu quả, HS hứng thú.",
   "HS lễ phép, biết quan tâm, giúp đỡ người khác. Không khí lớp học sôi nổi, hiệu quả.",
   "HS biết bày tỏ thái độ đồng tình, không đồng tình phù hợp. Giờ học hiệu quả.",
   "HS lập được kế hoạch rèn luyện bản thân phù hợp. Tiết học đạt mục tiêu.",
   "HS kể được tấm gương tốt, biết học tập noi theo. Tiết học đạt mục tiêu.",
   "HS tự tin giao tiếp, biết nhận lỗi và sửa lỗi. Tiết học đạt mục tiêu."
  ],
  "Khá": [
   "HS nêu được cách ứng xử; liên hệ bản thân còn chung chung. Kết quả đạt khá.",
   "HS đóng vai khá tích cực; vài em lúng túng khi xử lí tình huống. Kết quả đạt khá.",
   "HS nhận biết hành vi đúng, sai; vài em chưa mạnh dạn bày tỏ. Kết quả đạt khá.",
   "HS hiểu bài; việc thực hiện hành vi chưa thường xuyên. Giờ học đạt mục tiêu cơ bản.",
   "HS hoàn thành nhiệm vụ; vài em chưa tập trung khi thảo luận. Kết quả đạt khá.",
   "HS nêu được việc làm đúng; giải thích lí do còn hạn chế. Kết quả đạt khá.",
   "HS bày tỏ được thái độ; lí lẽ chưa rõ ràng. Lớp học tập nghiêm túc.",
   "HS lập được kế hoạch rèn luyện; nội dung còn chung chung. Kết quả đạt khá.",
   "HS kể được tấm gương tốt; chưa liên hệ bản thân. Lớp học tập nghiêm túc.",
   "HS có ý thức tốt; vài em chưa mạnh dạn nhận lỗi. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS nhận biết một phần chuẩn mực, liên hệ bản thân hạn chế. Hiệu quả chưa cao.",
   "HS rụt rè, ít bày tỏ ý kiến, xử lí tình huống chưa phù hợp. Hiệu quả chưa cao.",
   "HS chưa tích cực đóng vai, thảo luận nhóm. Kết quả học tập chưa đồng đều.",
   "Vài HS chưa phân biệt rõ hành vi đúng, sai. Kết quả học tập chưa đồng đều.",
   "Nề nếp chưa tốt, vài em chưa tập trung. Giờ học đạt yêu cầu tối thiểu.",
   "HS hiểu bài cơ bản nhưng chưa thể hiện bằng việc làm. Hiệu quả chưa cao.",
   "HS chưa biết bày tỏ thái độ trước hành vi đúng, sai. Hiệu quả chưa cao.",
   "HS chưa lập được kế hoạch rèn luyện bản thân. Hiệu quả giờ học chưa cao.",
   "HS kể tấm gương còn lúng túng, chưa đủ ý. Hiệu quả giờ học chưa cao.",
   "HS hiểu bài nhưng chưa tự giác thực hiện. Kết quả học tập chưa đồng đều."
  ],
  "Yếu": [
   "HS chưa nhận biết được hành vi đúng, sai. Giờ học chưa đạt yêu cầu đề ra.",
   "HS thụ động, chưa tham gia xử lí tình huống. Tiết học chưa đạt mục tiêu.",
   "HS chưa tập trung, mất trật tự trong giờ học. Tiết học chưa đạt mục tiêu.",
   "HS chưa liên hệ bản thân, chưa nêu được việc làm phù hợp. Mục tiêu bài học chưa đạt.",
   "Nhiều HS chưa nêu được hành vi đúng theo chuẩn mực. Kết quả học tập còn thấp.",
   "HS chưa có ý thức thực hiện chuẩn mực đã học. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa biết nhận lỗi, chưa có ý thức sửa lỗi. Hiệu quả giờ học thấp.",
   "HS chưa tham gia thảo luận, chưa bày tỏ được ý kiến. Kết quả còn thấp.",
   "HS chưa làm được việc phù hợp chuẩn mực đã học. Hiệu quả giờ học thấp.",
   "HS chưa giữ trật tự, chưa lễ phép trong giờ học. Hiệu quả giờ học thấp."
  ]
 },
 "Tự nhiên và Xã hội": {
  "Tốt": [
   "HS quan sát kĩ, nêu đúng đặc điểm sự vật, hiện tượng. Giờ học hiệu quả.",
   "HS thảo luận tích cực, liên hệ tốt với gia đình, trường học. Tiết học đạt mục tiêu.",
   "HS hứng thú khám phá, mạnh dạn đặt câu hỏi. Tiết học đạt kết quả tốt.",
   "HS biết giữ gìn sức khoẻ, bảo vệ môi trường như bài học. Giờ học hiệu quả.",
   "HS hợp tác nhóm tốt, trình bày kết quả rõ ràng, tự tin. Giờ học hiệu quả.",
   "HS biết thu thập thông tin, nhận xét đúng về sự vật. Giờ học hiệu quả.",
   "HS giữ vệ sinh cá nhân, ăn uống, nghỉ ngơi hợp lí. Giờ học hiệu quả.",
   "HS phân biệt, phân loại sự vật, hiện tượng đúng. Tiết học đạt kết quả tốt.",
   "HS biết cách phòng tránh nguy hiểm, giữ an toàn bản thân. Giờ học hiệu quả.",
   "HS yêu quý gia đình, trường lớp, biết chăm sóc cây, con vật. Giờ học hiệu quả."
  ],
  "Khá": [
   "HS nêu được đặc điểm chính; vài em còn thiếu ý. Lớp học tập nghiêm túc.",
   "HS thảo luận khá tích cực; liên hệ thực tế còn hạn chế. Lớp học tập nghiêm túc.",
   "HS hiểu bài; vài em trình bày chưa mạch lạc. Kết quả chung đạt mức khá.",
   "HS hoàn thành nhiệm vụ; vài em chưa chú ý quan sát. Giờ học đạt mục tiêu cơ bản.",
   "HS biết việc làm đúng để giữ an toàn; thực hiện chưa thường xuyên. Kết quả đạt khá.",
   "HS nắm kiến thức cơ bản; vài em lúng túng khi trả lời. Kết quả đạt khá.",
   "HS phân loại được sự vật; vài em còn nhầm lẫn. Lớp học tập nghiêm túc.",
   "HS biết cách giữ an toàn; chưa nêu được việc làm cụ thể. Kết quả đạt khá.",
   "HS có ý thức giữ vệ sinh; thực hiện chưa đều đặn. Kết quả đạt khá.",
   "HS trình bày được kết quả quan sát; còn thiếu ý. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS quan sát chưa kĩ, nêu đặc điểm còn thiếu, chưa đúng. Hiệu quả chưa cao.",
   "HS rụt rè, ít tham gia thảo luận, trình bày. Hiệu quả giờ học chưa cao.",
   "HS nắm kiến thức chưa chắc, liên hệ thực tế hạn chế. Hiệu quả giờ học chưa cao.",
   "Hoạt động nhóm chưa hiệu quả, vài em chưa tham gia. Kết quả học tập chưa đồng đều.",
   "Một số HS chưa tập trung, chưa hoàn thành nhiệm vụ. Giờ học đạt yêu cầu tối thiểu.",
   "HS hiểu bài cơ bản, chưa vận dụng vào thực tế. Mục tiêu bài học mới đạt một phần.",
   "HS phân biệt sự vật, hiện tượng còn nhầm lẫn. Tiết học đạt yêu cầu ở mức trung bình.",
   "HS chưa biết phòng tránh nguy hiểm thường gặp. Kết quả học tập chưa đồng đều.",
   "HS chưa có thói quen giữ vệ sinh cá nhân, lớp học. Hiệu quả chưa cao.",
   "HS chưa nêu được mối liên hệ giữa các sự vật. Không khí lớp còn trầm."
  ],
  "Yếu": [
   "HS chưa nêu được đặc điểm sự vật, hiện tượng. Tiết học chưa đạt mục tiêu.",
   "HS thụ động, chưa tham gia hoạt động học tập. Tiết học chưa đạt mục tiêu.",
   "HS chưa tập trung, nề nếp lớp chưa tốt. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa nắm kiến thức, chưa liên hệ thực tế. Mục tiêu bài học chưa đạt.",
   "Nhiều HS chưa nhận biết được sự vật, hiện tượng của bài. Kết quả học tập còn thấp.",
   "HS chưa trả lời được câu hỏi đơn giản. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa phân biệt được sự vật, hiện tượng đơn giản. Hiệu quả giờ học thấp.",
   "HS chưa có ý thức giữ an toàn, vệ sinh. Tiết học chưa đạt mục tiêu.",
   "HS chưa quan sát, chưa ghi nhớ kiến thức. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa hoàn thành phiếu học tập, chưa tham gia nhóm. Hiệu quả giờ học thấp."
  ]
 },
 "Khoa học": {
  "Tốt": [
   "HS làm thí nghiệm đúng cách, rút ra được kết luận. Tiết học đạt mục tiêu.",
   "HS giải thích được hiện tượng đơn giản trong thực tế. Tiết học đạt mục tiêu.",
   "HS hợp tác tốt khi thực hành, ghi chép kết quả khoa học. Giờ học hiệu quả.",
   "HS mạnh dạn đặt câu hỏi, đưa ra dự đoán và kiểm chứng. Giờ học hiệu quả.",
   "HS biết vận dụng kiến thức bảo vệ sức khoẻ, môi trường. Giờ học hiệu quả, HS hứng thú.",
   "HS tích cực, tự tin, trình bày rõ ràng, chính xác. Không khí lớp học sôi nổi, hiệu quả.",
   "HS phân loại, so sánh được vật, chất theo đặc điểm. Tiết học đạt mục tiêu.",
   "HS nêu được vai trò của sự vật với con người, sinh vật. Giờ học hiệu quả.",
   "HS thực hành an toàn, tiết kiệm, giữ vệ sinh dụng cụ. Giờ học hiệu quả.",
   "HS dùng sơ đồ, bảng để trình bày kết quả học tập. Giờ học hiệu quả."
  ],
  "Khá": [
   "HS nắm được kiến thức; giải thích hiện tượng còn lúng túng. Kết quả đạt khá.",
   "HS làm thí nghiệm khá tốt; ghi chép kết quả chưa đầy đủ. Lớp học tập nghiêm túc.",
   "HS hợp tác nhóm khá tốt; vài em còn phụ thuộc bạn. Kết quả chung đạt mức khá.",
   "HS hiểu bài; rút ra kết luận còn hạn chế. Giờ học đạt mục tiêu cơ bản.",
   "HS biết việc làm đúng; vận dụng vào thực tế chưa thường xuyên. Kết quả đạt khá.",
   "HS hoàn thành nhiệm vụ; vài em chưa tập trung quan sát. Kết quả đạt khá.",
   "HS phân loại được; chưa giải thích được tiêu chí phân loại. Kết quả đạt khá.",
   "HS nêu được vai trò; liên hệ còn chung chung. Kết quả chung đạt mức khá.",
   "HS thực hành an toàn; vài em chưa tiết kiệm vật liệu. Kết quả đạt khá.",
   "HS biết dùng sơ đồ, bảng; điền còn chưa đầy đủ. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS nắm kiến thức chưa chắc, chưa giải thích được hiện tượng. Hiệu quả chưa cao.",
   "HS thực hành lúng túng, chưa đúng các bước. Kết quả học tập chưa đồng đều.",
   "Nhóm thực hành chưa hiệu quả, vài em chưa tham gia thí nghiệm. Không khí lớp còn trầm.",
   "HS rụt rè, ít phát biểu, trình bày chưa rõ ý. Kết quả học tập chưa đồng đều.",
   "HS chưa liên hệ được kiến thức với thực tế. Giờ học đạt yêu cầu tối thiểu.",
   "Một số HS chưa hoàn thành phiếu học tập. Mục tiêu bài học mới đạt một phần.",
   "HS phân loại còn nhầm lẫn, chưa nêu được đặc điểm. Không khí lớp còn trầm.",
   "HS chưa nêu được vai trò của sự vật, hiện tượng. Không khí lớp còn trầm.",
   "HS thực hành chưa an toàn, chưa giữ vệ sinh dụng cụ. Hiệu quả chưa cao.",
   "HS chưa biết trình bày kết quả bằng sơ đồ, bảng. Không khí lớp còn trầm."
  ],
  "Yếu": [
   "HS chưa nắm kiến thức cơ bản của bài. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa biết quan sát, chưa thực hành theo hướng dẫn. Hiệu quả giờ học thấp.",
   "HS thụ động, chưa tham gia hoạt động nhóm. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa tập trung, nề nếp giờ thực hành chưa tốt. Mục tiêu bài học chưa đạt.",
   "Nhiều HS chưa đạt yêu cầu, chưa giải thích được hiện tượng. Kết quả học tập còn thấp.",
   "HS chưa trả lời được câu hỏi về hiện tượng đơn giản. Kết quả còn thấp.",
   "HS chưa nhận biết đặc điểm cơ bản của sự vật. Hiệu quả giờ học thấp.",
   "HS chưa thực hành, chưa ghi chép được kết quả. Tiết học chưa đạt mục tiêu.",
   "HS chưa có ý thức an toàn khi thực hành. Tiết học chưa đạt mục tiêu.",
   "HS chưa liên hệ kiến thức với cuộc sống. Giờ học chưa đạt yêu cầu đề ra."
  ]
 },
 "Lịch sử và Địa lí": {
  "Tốt": [
   "HS khai thác tốt lược đồ, nêu được nội dung chính. Tiết học đạt mục tiêu.",
   "HS kể lại sự kiện, nhân vật lịch sử ngắn gọn, rõ ràng. Tiết học đạt mục tiêu.",
   "HS chỉ đúng vị trí trên bản đồ, mô tả được đặc điểm tự nhiên. Giờ học hiệu quả.",
   "HS thảo luận tích cực, tự tin, biết liên hệ quê hương. Giờ học sôi nổi, đạt mục tiêu.",
   "HS sưu tầm, chia sẻ tư liệu liên quan bài học. Giờ học hiệu quả, HS hứng thú.",
   "HS hợp tác nhóm hiệu quả, rút ra nhận xét đúng. Tiết học đạt mục tiêu.",
   "HS sắp xếp sự kiện theo trình tự thời gian chính xác. Giờ học hiệu quả.",
   "HS mô tả được cảnh quan, hoạt động sản xuất của vùng. Giờ học hiệu quả.",
   "HS kể chuyện lịch sử hấp dẫn, thể hiện lòng tự hào dân tộc. Giờ học hiệu quả.",
   "HS biết so sánh đặc điểm giữa các vùng, các thời kì. Giờ học hiệu quả."
  ],
  "Khá": [
   "HS nắm được nội dung chính; kể sự kiện còn thiếu ý. Kết quả đạt khá.",
   "HS dùng bản đồ khá tốt; xác định vị trí còn chậm. Lớp học tập nghiêm túc.",
   "HS thảo luận khá tích cực; liên hệ địa phương còn hạn chế. Kết quả chung đạt mức khá.",
   "HS hiểu bài; vài em kể, mô tả còn chưa mạch lạc. Giờ học đạt mục tiêu cơ bản.",
   "HS hoàn thành nhiệm vụ; khai thác tư liệu chưa kĩ. Tiết học đạt yêu cầu ở mức khá.",
   "HS ghi nhớ kiến thức; còn nhầm tên, địa danh. Đa số HS hoàn thành nhiệm vụ học tập.",
   "HS sắp xếp được sự kiện; vài em còn nhầm thứ tự. Kết quả đạt khá.",
   "HS mô tả được đặc điểm vùng; còn thiếu ý. Kết quả chung đạt mức khá.",
   "HS kể được chuyện lịch sử; kể chưa mạch lạc. Kết quả chung đạt mức khá.",
   "HS so sánh được; rút ra nhận xét còn hạn chế. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS nắm kiến thức chưa chắc, nhầm lẫn sự kiện, địa danh. Hiệu quả chưa cao.",
   "Kĩ năng đọc bản đồ, lược đồ còn hạn chế. Hiệu quả giờ học chưa cao.",
   "HS rụt rè, ít tham gia thảo luận về sự kiện, địa danh. Hiệu quả giờ học chưa cao.",
   "HS chưa khai thác được tranh ảnh, tư liệu. Kết quả học tập chưa đồng đều.",
   "Hoạt động nhóm chưa hiệu quả, vài em chưa tập trung. Giờ học đạt yêu cầu tối thiểu.",
   "HS hiểu bài cơ bản, chưa liên hệ được thực tế. Mục tiêu bài học mới đạt một phần.",
   "HS chưa sắp xếp được sự kiện theo thời gian. Tiết học đạt yêu cầu ở mức trung bình.",
   "HS mô tả đặc điểm vùng còn sơ sài. Kết quả học tập chưa đồng đều.",
   "HS kể chuyện lịch sử lúng túng, chưa đủ ý. Hiệu quả giờ học chưa cao.",
   "HS chưa so sánh được các vùng, các thời kì. Hiệu quả giờ học chưa cao."
  ],
  "Yếu": [
   "HS chưa nắm nội dung chính của bài. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa xác định được vị trí trên bản đồ. Tiết học chưa đạt mục tiêu.",
   "HS thụ động, chưa tham gia khai thác tranh ảnh, bản đồ. Tiết học chưa đạt mục tiêu.",
   "HS chưa tập trung khi tìm hiểu sự kiện, địa danh. Mục tiêu bài học chưa đạt.",
   "Nhiều HS chưa nắm được sự kiện, địa danh của bài. Kết quả học tập còn thấp.",
   "HS chưa kể được sự kiện, chưa mô tả được đặc điểm cơ bản. Kết quả còn thấp.",
   "HS chưa ghi nhớ sự kiện, nhân vật lịch sử cơ bản. Kết quả còn thấp.",
   "HS chưa đọc được bản đồ, chưa nhận biết kí hiệu. Hiệu quả giờ học thấp.",
   "HS chưa mô tả được đặc điểm tự nhiên, dân cư. Hiệu quả giờ học thấp.",
   "HS chưa hoàn thành phiếu học tập, chưa thảo luận. Tiết học chưa đạt mục tiêu."
  ]
 },
 "Công nghệ": {
  "Tốt": [
   "HS thực hành đúng quy trình, sản phẩm đẹp, đạt yêu cầu. Giờ học hiệu quả.",
   "HS dùng dụng cụ an toàn, đúng cách, giữ vệ sinh khi thực hành. Tiết học đạt mục tiêu.",
   "HS hiểu bài, vận dụng được vào cuộc sống hằng ngày. Tiết học đạt kết quả tốt.",
   "HS hợp tác nhóm tốt, hoàn thành sản phẩm đúng thời gian. Giờ học sôi nổi, đạt mục tiêu.",
   "HS khéo léo, cẩn thận, có ý tưởng sáng tạo. Giờ học hiệu quả, HS hứng thú.",
   "HS biết tự nhận xét sản phẩm của mình và của bạn. Giờ học hiệu quả.",
   "HS dùng đúng đồ dùng công nghệ trong gia đình. Tiết học đạt kết quả tốt.",
   "HS đọc hiểu hướng dẫn, lắp ghép mô hình đúng, chắc chắn. Giờ học hiệu quả.",
   "HS chọn vật liệu phù hợp, biết tận dụng vật liệu tái chế. Giờ học hiệu quả.",
   "HS giới thiệu sản phẩm tự tin, rõ ràng. Giờ học sôi nổi, đạt mục tiêu."
  ],
  "Khá": [
   "HS hoàn thành sản phẩm; vài em làm chưa đúng quy trình. Kết quả đạt khá.",
   "HS thực hành khá tốt; sản phẩm chưa cân đối, chưa cẩn thận. Lớp học tập nghiêm túc.",
   "HS dùng dụng cụ đúng cách; chưa giữ vệ sinh khi thực hành. Kết quả chung đạt mức khá.",
   "HS hiểu bài; sáng tạo còn hạn chế. Tiết học đạt yêu cầu ở mức khá.",
   "HS hợp tác khá tốt; vài em còn phụ thuộc bạn. Tiết học đạt yêu cầu ở mức khá.",
   "HS nắm kiến thức; chưa liên hệ được thực tế. Đa số HS hoàn thành nhiệm vụ học tập.",
   "HS nhận biết đồ dùng công nghệ; chưa nêu cách dùng an toàn. Kết quả đạt khá.",
   "HS lắp ghép được mô hình; vài chỗ chưa chắc chắn. Lớp học tập nghiêm túc.",
   "HS chọn được vật liệu; chưa tận dụng vật liệu sẵn có. Kết quả đạt khá.",
   "HS giới thiệu được sản phẩm; vài em còn ngại trình bày. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS thực hành chưa đúng quy trình, sản phẩm chưa đạt. Không khí lớp còn trầm.",
   "HS dùng dụng cụ còn lúng túng, chưa an toàn. Hiệu quả giờ học chưa cao.",
   "Nhiều HS chưa hoàn thành sản phẩm đúng thời gian. Hiệu quả giờ học chưa cao.",
   "HS chưa chuẩn bị đủ vật liệu, dụng cụ. Kết quả học tập chưa đồng đều.",
   "Nhóm làm sản phẩm chưa hiệu quả, vài em chưa tham gia. Giờ học đạt yêu cầu tối thiểu.",
   "HS hiểu bài cơ bản, chưa liên hệ được đồ dùng trong gia đình. Hiệu quả chưa cao.",
   "HS chưa nêu được cách dùng an toàn đồ dùng công nghệ. Hiệu quả chưa cao.",
   "HS chưa đọc hiểu hướng dẫn, lắp ghép còn sai. Hiệu quả giờ học chưa cao.",
   "HS chọn vật liệu chưa phù hợp. Tiết học đạt yêu cầu ở mức trung bình.",
   "HS chưa trình bày được sản phẩm của mình. Kết quả học tập chưa đồng đều."
  ],
  "Yếu": [
   "HS chưa làm được sản phẩm theo yêu cầu. Tiết học chưa đạt mục tiêu.",
   "HS chưa biết dùng dụng cụ, chưa đảm bảo an toàn. Hiệu quả giờ học thấp.",
   "HS thiếu vật liệu, chưa tham gia thực hành. Giờ học chưa đạt yêu cầu đề ra.",
   "HS đùa nghịch với dụng cụ khi thực hành. Giờ học chưa đạt yêu cầu đề ra.",
   "Nhiều HS chưa thực hiện được quy trình làm sản phẩm. Kết quả học tập còn thấp.",
   "HS thụ động, phụ thuộc bạn và GV. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa nhận biết đồ dùng công nghệ thông dụng. Phần lớn HS chưa đạt yêu cầu bài học.",
   "HS chưa lắp ghép được mô hình theo hướng dẫn. Tiết học chưa đạt mục tiêu.",
   "HS chưa có ý thức dùng vật liệu tiết kiệm, an toàn. Kết quả còn thấp.",
   "HS chưa hoàn thành, chưa giữ gìn sản phẩm. Giờ học chưa đạt yêu cầu đề ra."
  ]
 },
 "Giáo dục thể chất": {
  "Tốt": [
   "HS thực hiện động tác đúng, đẹp, đều, an toàn. Tiết học đạt kết quả tốt.",
   "HS tập luyện tích cực, chấp hành tốt hiệu lệnh. Tiết học đạt kết quả tốt.",
   "HS chơi trò chơi vận động hào hứng, đúng luật, đoàn kết. Tiết học đạt kết quả tốt.",
   "HS khởi động kĩ, trang phục gọn gàng, giữ trật tự khi tập. Giờ học hiệu quả.",
   "HS biết tự tập, sửa sai cho bạn, hợp tác tốt. Giờ học hiệu quả, HS hứng thú.",
   "HS có ý thức rèn luyện sức khoẻ, hoàn thành tốt bài tập. Giờ học hiệu quả.",
   "HS tập hợp đội hình nhanh, trật tự, đúng kĩ thuật. Tiết học đạt mục tiêu.",
   "HS phối hợp động tác nhịp nhàng, khéo léo. Giờ học sôi nổi, đạt mục tiêu.",
   "HS vận dụng bài tập vào vui chơi, rèn luyện hằng ngày. Giờ học hiệu quả.",
   "HS thi đua sôi nổi, có tinh thần đồng đội, biết cổ vũ bạn. Giờ học hiệu quả."
  ],
  "Khá": [
   "HS thực hiện đúng động tác; vài em chưa đều, chưa đẹp. Kết quả đạt khá.",
   "HS tập luyện khá tích cực; vài em còn đùa nghịch. Lớp học tập nghiêm túc.",
   "HS chơi nhiệt tình; vài em chưa chấp hành đúng luật chơi. Kết quả chung đạt mức khá.",
   "HS làm được động tác cơ bản; sức bền còn hạn chế. Giờ học đạt mục tiêu cơ bản.",
   "HS hợp tác nhóm khá tốt; vài em chưa chủ động tập. Kết quả đạt khá.",
   "HS chấp hành hiệu lệnh; vài em khởi động chưa kĩ. Lớp học tập nghiêm túc.",
   "HS tập hợp đội hình được; vài em còn chậm. Tiết học diễn ra nghiêm túc, đạt yêu cầu.",
   "HS phối hợp động tác khá tốt; chưa thật nhịp nhàng. Lớp học tập nghiêm túc.",
   "HS thi đua nhiệt tình; vài em chưa có tinh thần đồng đội. Kết quả đạt khá.",
   "HS tập luyện đều; ý thức tự tập ở nhà chưa cao. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS thực hiện động tác chưa đúng, chưa đều. Kết quả học tập chưa đồng đều.",
   "HS chưa tập trung, mất trật tự khi tập. Kết quả học tập chưa đồng đều.",
   "HS chưa chấp hành tốt hiệu lệnh, luật chơi. Kết quả học tập chưa đồng đều.",
   "Vài HS trang phục chưa phù hợp, khởi động chưa kĩ. Kết quả học tập chưa đồng đều.",
   "HS tập luyện chưa tích cực, sức bền hạn chế. Giờ học đạt yêu cầu tối thiểu.",
   "HS làm được một phần động tác, phối hợp chưa nhịp nhàng. Hiệu quả chưa cao.",
   "HS tập hợp đội hình chậm, chưa đúng vị trí. Tiết học đạt yêu cầu ở mức trung bình.",
   "HS phối hợp động tác còn lúng túng. Mục tiêu bài học mới đạt một phần.",
   "HS chưa có tinh thần đồng đội khi thi đua. Hiệu quả giờ học chưa cao.",
   "HS chưa có thói quen vận động, rèn luyện. Kết quả học tập chưa đồng đều."
  ],
  "Yếu": [
   "HS chưa thực hiện được động tác theo yêu cầu. Tiết học chưa đạt mục tiêu.",
   "Nề nếp giờ tập chưa tốt, chưa đảm bảo an toàn. Hiệu quả giờ học thấp.",
   "HS ngại vận động, chưa tham gia tập luyện. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa chấp hành hiệu lệnh, luật chơi. Giờ học chưa đạt yêu cầu đề ra.",
   "Nhiều HS chưa thực hiện được động tác, bài tập. Kết quả học tập còn thấp.",
   "HS chưa chuẩn bị trang phục, chưa khởi động đủ. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa tập hợp được đội hình theo hiệu lệnh. Phần lớn HS chưa đạt yêu cầu bài học.",
   "HS chưa phối hợp được động tác, dễ mất thăng bằng. Hiệu quả giờ học thấp.",
   "HS chưa đảm bảo an toàn khi tập, khi chơi. Tiết học chưa đạt mục tiêu.",
   "HS chưa có ý thức tập luyện, hay nghỉ tập. Tiết học chưa đạt mục tiêu."
  ]
 },
 "Âm nhạc": {
  "Tốt": [
   "HS hát đúng giai điệu, lời ca, thể hiện được tính chất bài hát. Giờ học hiệu quả.",
   "HS hát kết hợp vận động phụ hoạ tự nhiên, hào hứng. Tiết học đạt mục tiêu.",
   "HS gõ đệm đúng phách, nhịp, giữ tốc độ ổn định. Tiết học đạt kết quả tốt.",
   "HS nghe nhạc tập trung, nêu được cảm nhận về bài hát. Giờ học sôi nổi, đạt mục tiêu.",
   "HS biểu diễn tự tin, phối hợp nhóm tốt. Giờ học hiệu quả, HS hứng thú.",
   "Giờ học vui tươi, HS tích cực tham gia hoạt động âm nhạc. Giờ học hiệu quả.",
   "HS thể hiện được sắc thái bài hát, hát hoà giọng tốt. Giờ học hiệu quả.",
   "HS dùng nhạc cụ gõ đúng cách, đệm nhịp nhàng. Tiết học đạt kết quả tốt.",
   "HS biết nhận xét phần trình bày của bạn, biết cổ vũ bạn. Giờ học hiệu quả.",
   "HS sáng tạo động tác phụ hoạ, biểu diễn có cảm xúc. Giờ học hiệu quả."
  ],
  "Khá": [
   "HS hát đúng giai điệu; vài em chưa thuộc lời, chưa rõ lời. Kết quả đạt khá.",
   "HS gõ đệm khá tốt; vài em gõ chưa đều, chưa đúng phách. Lớp học tập nghiêm túc.",
   "HS vận động phụ hoạ khá tự nhiên; vài em còn ngại biểu diễn. Kết quả đạt khá.",
   "HS nghe nhạc tập trung; cảm nhận còn chung chung. Giờ học đạt mục tiêu cơ bản.",
   "HS hoàn thành nhiệm vụ; vài em hát còn la, chưa đúng cao độ. Kết quả đạt khá.",
   "HS tham gia khá tích cực; đọc nhạc còn hạn chế. Lớp học tập nghiêm túc.",
   "HS hát hoà giọng khá tốt; vài em hát to, chưa đều. Kết quả đạt khá.",
   "HS dùng được nhạc cụ; vài em gõ chưa đúng cách. Lớp học tập nghiêm túc.",
   "HS biết nhận xét; nhận xét còn chung chung. Giờ học đạt mục tiêu cơ bản.",
   "HS biểu diễn được; chưa thể hiện cảm xúc. Giờ học đạt mục tiêu cơ bản."
  ],
  "TB": [
   "HS hát chưa đúng giai điệu, chưa thuộc lời. Kết quả học tập chưa đồng đều.",
   "HS gõ đệm chưa đúng phách, nhịp. Tiết học đạt yêu cầu ở mức trung bình.",
   "HS rụt rè, ngại hát, ngại biểu diễn. Mục tiêu bài học mới đạt một phần.",
   "Một số HS chưa tập trung, còn mất trật tự. Kết quả học tập chưa đồng đều.",
   "HS làm được một phần yêu cầu, phụ hoạ chưa phù hợp. Hiệu quả chưa cao.",
   "HS nghe nhạc chưa tập trung, chưa nêu được cảm nhận. Mục tiêu bài học mới đạt một phần.",
   "HS hát chưa hoà giọng, chưa đều. Tiết học đạt yêu cầu ở mức trung bình.",
   "HS dùng nhạc cụ chưa đúng cách. Nhìn chung giờ học mới đạt yêu cầu ở mức trung bình.",
   "HS chưa biết nhận xét phần trình bày của bạn. Hiệu quả giờ học chưa cao.",
   "HS chưa thể hiện được tính chất bài hát. Kết quả học tập chưa đồng đều."
  ],
  "Yếu": [
   "HS chưa hát được bài hát, chưa thuộc lời. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa gõ đệm được theo phách, nhịp. Giờ học chưa đạt yêu cầu đề ra.",
   "HS thụ động, chưa tham gia hoạt động âm nhạc. Tiết học chưa đạt mục tiêu.",
   "Nề nếp lớp chưa tốt, HS chưa tập trung. Giờ học chưa đạt yêu cầu đề ra.",
   "Nhiều HS chưa hát, gõ đệm được theo yêu cầu. Kết quả học tập còn thấp.",
   "HS chưa cảm nhận được tính chất bài hát. Giờ học chưa đạt yêu cầu đề ra.",
   "HS hát lệch nhiều, chưa theo được giai điệu. Phần lớn HS chưa đạt yêu cầu bài học.",
   "HS chưa dùng được nhạc cụ gõ. Nhìn chung tiết học chưa đạt mục tiêu, kết quả còn thấp.",
   "HS ngại ngùng, chưa tham gia biểu diễn. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa giữ trật tự khi nghe nhạc, biểu diễn. Tiết học chưa đạt mục tiêu."
  ]
 },
 "Mĩ thuật": {
  "Tốt": [
   "HS thể hiện ý tưởng tốt, bố cục hợp lí, màu sắc hài hoà. Giờ học hiệu quả.",
   "HS dùng màu, chất liệu linh hoạt, sản phẩm đẹp. Tiết học đạt kết quả tốt.",
   "HS mạnh dạn nhận xét sản phẩm của mình và của bạn. Tiết học đạt kết quả tốt.",
   "HS hợp tác nhóm tốt, hoàn thành bài vẽ, nặn đúng thời gian. Giờ học hiệu quả.",
   "HS hứng thú, cẩn thận, giữ vệ sinh khi thực hành. Không khí lớp học sôi nổi, hiệu quả.",
   "HS biết vận dụng vào trang trí đồ vật, góc học tập. Giờ học hiệu quả.",
   "HS kết hợp nhiều chất liệu tạo sản phẩm độc đáo. Tiết học đạt mục tiêu.",
   "HS thể hiện hình ảnh sinh động, có đậm nhạt, chính phụ. Giờ học hiệu quả.",
   "HS trưng bày, giới thiệu sản phẩm tự tin, nêu rõ ý tưởng. Giờ học hiệu quả.",
   "HS cảm nhận được vẻ đẹp của tác phẩm, đồ vật xung quanh. Giờ học hiệu quả."
  ],
  "Khá": [
   "HS hoàn thành sản phẩm; bố cục chưa cân đối. Kết quả chung đạt mức khá.",
   "HS thực hành khá tốt; phối màu chưa hài hoà. Kết quả chung đạt mức khá.",
   "HS có ý tưởng; thể hiện còn hạn chế. Giờ học đạt mục tiêu cơ bản.",
   "HS nhận xét được sản phẩm; vài em còn ngại chia sẻ. Giờ học đạt mục tiêu cơ bản.",
   "HS cẩn thận; vài em chưa giữ vệ sinh khi thực hành. Kết quả đạt khá.",
   "HS hợp tác khá tốt; vài em còn để bạn làm thay. Kết quả đạt khá.",
   "HS kết hợp được chất liệu; chưa khai thác hết vật liệu. Kết quả đạt khá.",
   "HS vẽ được hình ảnh; chưa có đậm nhạt, chính phụ. Lớp học tập nghiêm túc.",
   "HS giới thiệu được sản phẩm; chưa nói rõ ý tưởng. Lớp học tập nghiêm túc.",
   "HS cảm nhận được vẻ đẹp; diễn đạt còn chung chung. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS quan sát chưa kĩ, sản phẩm chưa rõ ý tưởng. Không khí lớp còn trầm.",
   "HS chưa hoàn thành sản phẩm đúng thời gian. Kết quả học tập chưa đồng đều.",
   "HS dùng màu, chất liệu còn lúng túng. Mục tiêu bài học mới đạt một phần.",
   "Một số HS chưa chuẩn bị đủ đồ dùng học tập. Kết quả học tập chưa đồng đều.",
   "HS rụt rè, chưa nhận xét được sản phẩm. Giờ học đạt yêu cầu tối thiểu.",
   "HS chưa tập trung, chưa giữ vệ sinh khi thực hành. Mục tiêu bài học mới đạt một phần.",
   "HS vẽ hình chưa rõ, chưa có đậm nhạt. Tiết học đạt yêu cầu ở mức trung bình.",
   "HS chưa biết kết hợp chất liệu. Nhìn chung giờ học mới đạt yêu cầu ở mức trung bình.",
   "HS chưa giới thiệu được sản phẩm của mình. Kết quả học tập chưa đồng đều.",
   "HS chưa cảm nhận được vẻ đẹp của tác phẩm. Hiệu quả giờ học chưa cao."
  ],
  "Yếu": [
   "HS chưa vẽ, nặn được sản phẩm theo yêu cầu. Tiết học chưa đạt mục tiêu.",
   "HS thiếu đồ dùng, chưa tham gia thực hành. Giờ học chưa đạt yêu cầu đề ra.",
   "HS thụ động, chưa có ý tưởng thể hiện. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa tập trung, chưa hứng thú với hoạt động tạo hình. Mục tiêu bài học chưa đạt.",
   "Nhiều HS chưa đạt yêu cầu, sản phẩm chưa thể hiện nội dung. Kết quả học tập còn thấp.",
   "HS chưa biết dùng màu, dụng cụ vẽ, nặn. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa vẽ, nặn được hình đơn giản. Phần lớn HS chưa đạt yêu cầu bài học.",
   "HS chưa biết chọn màu, tô màu còn lem. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa hoàn thành bài vẽ, chưa giữ gìn sản phẩm. Hiệu quả giờ học thấp.",
   "HS chưa giữ vệ sinh khi thực hành, làm bẩn bàn ghế. Hiệu quả giờ học thấp."
  ]
 },
 "HĐTN": {
  "Tốt": [
   "HS tích cực tham gia, mạnh dạn chia sẻ trải nghiệm bản thân. Giờ học hiệu quả.",
   "HS hợp tác nhóm tốt, hoàn thành nhiệm vụ, biết giúp đỡ bạn. Tiết học đạt mục tiêu.",
   "HS biết liên hệ bản thân, đề xuất việc làm phù hợp. Tiết học đạt kết quả tốt.",
   "Hoạt động sôi nổi, HS hứng thú, tự tin. Đa số HS hoàn thành tốt yêu cầu bài học.",
   "HS giao tiếp, ứng xử tốt trong tình huống. Giờ học hiệu quả, HS hứng thú.",
   "HS chấp hành tốt nề nếp, tham gia đầy đủ hoạt động chung. Giờ học hiệu quả.",
   "HS biết tự đánh giá, rút kinh nghiệm sau hoạt động. Tiết học đạt mục tiêu.",
   "HS tích cực trong hoạt động tập thể, có ý thức xây dựng lớp. Giờ học hiệu quả.",
   "HS biết quan tâm, chia sẻ, giúp đỡ người thân, bạn bè. Giờ học hiệu quả.",
   "HS biết tự phục vụ, làm việc nhà vừa sức. Tiết học đạt kết quả tốt."
  ],
  "Khá": [
   "HS tham gia tích cực; vài em còn rụt rè khi chia sẻ. Kết quả đạt khá.",
   "HS tham gia nhóm khá tốt; vài em còn để bạn làm thay. Lớp học tập nghiêm túc.",
   "HS biết liên hệ bản thân; vận dụng chưa thường xuyên. Kết quả chung đạt mức khá.",
   "HS hoàn thành nhiệm vụ; xử lí tình huống còn lúng túng. Giờ học đạt mục tiêu cơ bản.",
   "HS chấp hành nề nếp; vài em chưa tập trung khi tham gia. Kết quả đạt khá.",
   "HS có ý thức tham gia; tự đánh giá còn hạn chế. Kết quả đạt khá.",
   "HS biết tự đánh giá; nhận xét còn chung chung. Tiết học diễn ra nghiêm túc, đạt yêu cầu.",
   "HS tham gia hoạt động tập thể; chưa thật chủ động. Lớp học tập nghiêm túc.",
   "HS biết quan tâm bạn bè; việc làm cụ thể còn ít. Kết quả đạt khá.",
   "HS biết tự phục vụ; còn phụ thuộc người lớn. Kết quả chung đạt mức khá."
  ],
  "TB": [
   "HS tham gia chưa tích cực, còn rụt rè. Kết quả học tập chưa đồng đều.",
   "Nhóm trải nghiệm chưa hiệu quả, vài em đứng ngoài hoạt động. Không khí lớp còn trầm.",
   "HS chưa biết liên hệ bản thân, đề xuất còn chung chung. Hiệu quả giờ học chưa cao.",
   "Nề nếp chưa tốt, vài em mất trật tự khi hoạt động. Kết quả học tập chưa đồng đều.",
   "HS xử lí tình huống chưa phù hợp, giao tiếp còn hạn chế. Hiệu quả chưa cao.",
   "HS hoàn thành nhiệm vụ ở mức cơ bản. Mục tiêu bài học mới đạt một phần.",
   "HS chưa biết tự đánh giá sau hoạt động. Tiết học đạt yêu cầu ở mức trung bình.",
   "HS tham gia hoạt động tập thể chưa đầy đủ, chưa nhiệt tình. Hiệu quả chưa cao.",
   "HS chưa biết chia sẻ, giúp đỡ bạn. Mục tiêu bài học mới đạt một phần.",
   "HS chưa có kĩ năng tự phục vụ. Mục tiêu bài học mới đạt một phần."
  ],
  "Yếu": [
   "HS chưa tham gia hoạt động, chưa hoàn thành nhiệm vụ. Hiệu quả giờ học thấp.",
   "HS thụ động, chưa chia sẻ được trải nghiệm bản thân. Hiệu quả giờ học thấp.",
   "Nề nếp chưa tốt, HS mất trật tự, chưa tập trung. Tiết học chưa đạt mục tiêu.",
   "HS chưa biết hợp tác nhóm, chưa làm được nhiệm vụ. Mục tiêu bài học chưa đạt.",
   "Nhiều HS chưa đạt yêu cầu của hoạt động. Kết quả học tập còn thấp.",
   "HS chưa biết ứng xử phù hợp trong tình huống. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa tham gia hoạt động tập thể, còn tách khỏi nhóm. Kết quả còn thấp.",
   "HS chưa biết tự phục vụ bản thân. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa thể hiện sự quan tâm, chia sẻ. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa nhận ra điểm mạnh, điểm hạn chế của bản thân. Hiệu quả giờ học thấp."
  ]
 },
 "Chung": {
  "Tốt": [
   "HS học tập tích cực, hiểu bài, vận dụng tốt vào thực hành. Giờ học hiệu quả.",
   "HS chuẩn bị bài chu đáo, hợp tác nhóm hiệu quả. Tiết học đạt mục tiêu.",
   "Giờ học đạt mục tiêu, HS tập trung, mạnh dạn phát biểu. Tiết học đạt kết quả tốt.",
   "Lớp tự giác, trật tự, trình bày kết quả rõ ràng. Giờ học sôi nổi, đạt mục tiêu.",
   "HS hứng thú, chủ động khám phá, vận dụng linh hoạt. Không khí lớp học sôi nổi, hiệu quả.",
   "Không khí học tập sôi nổi, HS tự tin, hoàn thành tốt yêu cầu. Giờ học hiệu quả.",
   "HS tự giác hoàn thành nhiệm vụ, biết tự đánh giá kết quả. Giờ học hiệu quả.",
   "HS mạnh dạn nêu câu hỏi, lắng nghe và tôn trọng bạn. Giờ học hiệu quả.",
   "HS vận dụng được kiến thức vào tình huống thực tế. Tiết học đạt mục tiêu.",
   "Lớp đoàn kết, hỗ trợ nhau trong học tập, nề nếp tốt. Giờ học hiệu quả."
  ],
  "Khá": [
   "Đa số HS hiểu bài; vài em chưa mạnh dạn phát biểu. Kết quả đạt khá.",
   "HS nắm kiến thức cơ bản; vận dụng còn chậm. Kết quả chung đạt mức khá.",
   "HS tập trung, hợp tác khá tốt; vài em chưa chú ý. Kết quả chung đạt mức khá.",
   "Giờ học đạt mục tiêu cơ bản; trình bày chưa cẩn thận. Kết quả đạt khá.",
   "HS có nề nếp khá tốt; vài em lúng túng khi nêu ý kiến. Kết quả đạt khá.",
   "Lớp hiểu bài, khá sôi nổi; vài em tiếp thu chậm. Lớp học tập nghiêm túc.",
   "HS hoàn thành nhiệm vụ; tự đánh giá còn hạn chế. Lớp học tập nghiêm túc.",
   "HS lắng nghe tốt; vài em chưa mạnh dạn hỏi. Kết quả chung đạt mức khá.",
   "HS hiểu bài; vận dụng vào thực tế còn lúng túng. Lớp học tập nghiêm túc.",
   "Lớp có nề nếp khá tốt; vài em còn nói chuyện riêng. Lớp học tập nghiêm túc."
  ],
  "TB": [
   "HS hoàn thành bài nhưng chưa tích cực, còn lúng túng khi thực hành. Hiệu quả chưa cao.",
   "HS nắm một phần kiến thức, vận dụng còn hạn chế. Không khí lớp còn trầm.",
   "Nề nếp chưa tốt, vài HS mất trật tự, thiếu tập trung. Hiệu quả giờ học chưa cao.",
   "HS chưa chủ động, ít phát biểu, nhóm chưa hiệu quả. Kết quả học tập chưa đồng đều.",
   "Nhiều HS chưa hoàn thành bài đúng thời gian. Giờ học đạt yêu cầu tối thiểu.",
   "Vài HS chưa chuẩn bị bài, đồ dùng học tập. Mục tiêu bài học mới đạt một phần.",
   "HS chưa tự giác, còn chờ GV nhắc nhở. Tiết học đạt yêu cầu ở mức trung bình.",
   "HS chưa mạnh dạn hỏi khi chưa hiểu bài. Kết quả học tập chưa đồng đều.",
   "HS chưa vận dụng được kiến thức vào tình huống mới. Không khí lớp còn trầm.",
   "Tiến độ hoàn thành của HS chưa đồng đều. Kết quả học tập chưa đồng đều."
  ],
  "Yếu": [
   "Giờ học chưa đạt mục tiêu, nhiều HS chưa nắm bài. Hiệu quả giờ học thấp.",
   "Nề nếp lớp chưa tốt, HS mất trật tự, thiếu tập trung. Hiệu quả giờ học thấp.",
   "HS thụ động, rất ít phát biểu, nhóm chưa hiệu quả. Tiết học chưa đạt mục tiêu.",
   "Đa số HS chưa nắm được kiến thức, kĩ năng của bài. Mục tiêu bài học chưa đạt.",
   "Nhiều HS còn nhầm lẫn kiến thức, thực hành chưa đạt. Kết quả học tập còn thấp.",
   "Nhiều HS chưa chuẩn bị sách vở, đồ dùng. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa hiểu yêu cầu, chưa biết bắt đầu từ đâu. Hiệu quả giờ học thấp.",
   "HS chưa tự giác, thường mất tập trung. Giờ học chưa đạt yêu cầu đề ra.",
   "HS chưa hoàn thành bài, chưa nắm kiến thức nền. Tiết học chưa đạt mục tiêu.",
   "Lớp chưa có ý thức hợp tác, giúp đỡ nhau. Tiết học chưa đạt mục tiêu."
  ]
 }
};
