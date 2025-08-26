interface EditModeInstructionsProps {
  selectedCount: number;
}

export default function EditModeInstructions({ selectedCount }: EditModeInstructionsProps) {
  return (
    <div className="relative">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-100/50 to-indigo-100/50 rounded-2xl blur-xl opacity-60"></div>
      <div className="relative bg-white/90 backdrop-blur-sm rounded-2xl p-6 border border-blue-200/60 shadow-lg">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-xl flex items-center justify-center shadow-md">
            <span className="text-white text-lg">💡</span>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-gray-800 mb-2">
              编辑成就展示
            </h4>
            <p className="text-gray-600 leading-relaxed">
              点击选择要展示的成就，再次点击可取消选择。保存后将按照你的选择顺序进行展示。
            </p>
            <div className="mt-3 flex items-center gap-2 text-sm text-gray-500">
              <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
              <span>已选择 {selectedCount} 个成就</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}